import { NextResponse } from "next/server";
import { guard } from "@/lib/route";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/supabase/server";
import { ACCEPT_MIME, MAX_FILE_BYTES, ROLES, questionById, type Role } from "@/lib/forms";
import { isAcceptingApplications, windows } from "@/lib/settings";

const Body = z.object({
  role: z.enum(ROLES),
  qid: z.string().min(1).max(64),
  name: z.string().min(1).max(300),
  type: z.string().max(200).default(""),
  size: z.number().int().positive().max(MAX_FILE_BYTES),
});

/* Hands back a one-shot signed PUT url.

   The browser never chooses the path and never holds a storage credential:
   the server picks a random name under the role's folder, so one applicant
   cannot overwrite another's certificate by guessing a file name, and the
   bucket stays closed to anon entirely. */
async function handlePOST(req: Request) {
  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }

  const role = body.role as Role;
  const win = await windows();
  if (!isAcceptingApplications(win[role])) {
    return NextResponse.json({ error: "applications for this role are closed" }, { status: 403 });
  }

  const q = questionById(role, body.qid);
  if (!q || q.type !== "file") {
    return NextResponse.json({ error: "no such upload on this form" }, { status: 400 });
  }

  const allowed = ACCEPT_MIME[q.accept ?? "doc"];
  if (body.type && !allowed.includes(body.type)) {
    return NextResponse.json({ error: "that file type is not accepted here" }, { status: 400 });
  }

  const ext = (body.name.match(/\.([A-Za-z0-9]{1,8})$/)?.[1] ?? "bin").toLowerCase();
  const path = `${role}/${body.qid}/${randomUUID()}.${ext}`;

  const { data, error } = await db().storage.from("applications").createSignedUploadUrl(path);
  if (error || !data) {
    return NextResponse.json({ error: "could not start the upload" }, { status: 502 });
  }

  return NextResponse.json({ path: data.path, token: data.token, url: data.signedUrl });
}

export const POST = guard(handlePOST);
