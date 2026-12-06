import { NextResponse } from "next/server";
import { guard } from "@/lib/route";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/supabase/server";
import { getPortalSession } from "@/lib/session";
import { ACCEPT_MIME, MAX_FILE_BYTES } from "@/lib/forms";
import { clientIp, log } from "@/lib/audit";

const Start = z.object({
  step: z.literal("start"),
  name: z.string().min(1).max(300),
  type: z.string().max(200).default(""),
  size: z.number().int().positive().max(MAX_FILE_BYTES),
});

const Done = z.object({
  step: z.literal("done"),
  path: z.string().max(500),
  name: z.string().min(1).max(300),
});

async function handlePOST(req: Request) {
  const session = await getPortalSession();
  if (!session) return NextResponse.json({ error: "sign in first" }, { status: 401 });

  let body: z.infer<typeof Start> | z.infer<typeof Done>;
  try {
    body = z.union([Start, Done]).parse(await req.json());
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }

  // Receipts live under the application's own id, so the path a person can be
  // given is bounded by who they are signed in as.
  const prefix = `${session.applicationId}/`;

  if (body.step === "start") {
    if (body.type && !ACCEPT_MIME.doc.includes(body.type)) {
      return NextResponse.json({ error: "upload a PDF or a photo" }, { status: 400 });
    }
    const ext = (body.name.match(/\.([A-Za-z0-9]{1,8})$/)?.[1] ?? "bin").toLowerCase();
    const path = `${prefix}${randomUUID()}.${ext}`;
    const { data, error } = await db().storage.from("receipts").createSignedUploadUrl(path);
    if (error || !data) return NextResponse.json({ error: "could not start the upload" }, { status: 502 });
    return NextResponse.json({ path: data.path, token: data.token, url: data.signedUrl });
  }

  if (!body.path.startsWith(prefix)) {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }

  const { error } = await db()
    .from("payments")
    .update({
      receipt_path: body.path,
      receipt_name: body.name.slice(0, 300),
      receipt_at: new Date().toISOString(),
      // The board still confirms by hand: a receipt is a claim, not a payment.
      status: "submitted",
    })
    .eq("application_id", session.applicationId);

  if (error) return NextResponse.json({ error: "could not record it" }, { status: 500 });

  await log(`applicant:${session.hint}`, "payment.receipt_uploaded", {
    subjectType: "application", subjectId: session.applicationId,
    detail: { name: body.name }, ip: clientIp(req),
  });

  return NextResponse.json({ ok: true });
}

export const POST = guard(handlePOST);
