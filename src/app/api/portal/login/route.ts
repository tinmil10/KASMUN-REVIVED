import { NextResponse } from "next/server";
import { guard } from "@/lib/route";
import { z } from "zod";
import { redeemCode } from "@/lib/codes";
import { setPortalSession } from "@/lib/session";
import { clientIp, log } from "@/lib/audit";

const Body = z.object({ code: z.string().min(4).max(40) });

/* Codes are short enough to guess at scale, so attempts are slowed down per
   address. One scrypt verification per attempt is the other half of that: a
   wrong code costs the attacker real work, not just a round trip. */
const attempts = new Map<string, { n: number; until: number }>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_TRIES = 10;

function throttled(ip: string): boolean {
  const now = Date.now();
  const rec = attempts.get(ip);
  if (!rec || rec.until < now) {
    attempts.set(ip, { n: 1, until: now + WINDOW_MS });
    return false;
  }
  rec.n += 1;
  return rec.n > MAX_TRIES;
}

async function handlePOST(req: Request) {
  const ip = clientIp(req) ?? "unknown";
  if (throttled(ip)) {
    return NextResponse.json({ error: "too many tries — wait ten minutes" }, { status: 429 });
  }

  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }

  const found = await redeemCode(body.code);
  if (!found) {
    await log("anonymous", "portal.login_failed", { detail: { ip }, ip });
    return NextResponse.json({ error: "that code is not recognised" }, { status: 401 });
  }

  await setPortalSession(found);
  await log(`applicant:${found.hint}`, "portal.login", {
    subjectType: "application", subjectId: found.applicationId, ip,
  });

  return NextResponse.json({ ok: true });
}

export const POST = guard(handlePOST);
