import { NextResponse } from "next/server";
import { guard } from "@/lib/route";
import { db } from "@/lib/supabase/server";
import { log, clientIp } from "@/lib/audit";
import { bumpVote, ensureVoterHash, voteOptions, voteSettings, voteState } from "@/lib/vote";

async function handlePOST(req: Request) {
  const settings = await voteSettings();
  const state = voteState(settings);
  if (state !== "open" && state !== "closing") {
    return NextResponse.json({ error: "voting is not open" }, { status: 409 });
  }

  let body: { picks?: unknown };
  try {
    body = (await req.json()) as { picks?: unknown };
  } catch {
    return NextResponse.json({ error: "could not read that" }, { status: 400 });
  }

  /* Only ids that are actually on the ballot survive this, so a crafted
     request cannot vote for a committee that was never a candidate, nor vote
     for the same one twice to inflate it. */
  const live = new Set((await voteOptions()).map((o) => o.id));
  const picks = Array.isArray(body.picks)
    ? [...new Set(body.picks.filter((p): p is string => typeof p === "string" && live.has(p)))]
    : [];

  if (picks.length === 0) {
    return NextResponse.json({ error: "pick at least one committee" }, { status: 400 });
  }
  if (picks.length > settings.maxPicks) {
    return NextResponse.json(
      { error: `pick at most ${settings.maxPicks}` },
      { status: 400 },
    );
  }

  const voterHash = await ensureVoterHash();

  // One ballot per browser. Voting again replaces the picks rather than
  // adding a second ballot, so changing your mind is not ballot-stuffing.
  const { data: ballot, error: ballotError } = await db()
    .from("ballots")
    .upsert({ voter_hash: voterHash }, { onConflict: "voter_hash" })
    .select("id")
    .single();

  if (ballotError || !ballot) {
    console.error("ballot upsert failed", ballotError);
    return NextResponse.json({ error: "the vote did not save. try again." }, { status: 500 });
  }

  await db().from("ballot_picks").delete().eq("ballot_id", ballot.id);
  const { error: picksError } = await db()
    .from("ballot_picks")
    .insert(picks.map((option_id, i) => ({ ballot_id: ballot.id, option_id, rank: i })));

  if (picksError) {
    console.error("ballot picks insert failed", picksError);
    return NextResponse.json({ error: "the vote did not save. try again." }, { status: 500 });
  }

  await log("voter", "vote.cast", {
    subjectType: "ballot",
    subjectId: ballot.id,
    detail: { count: picks.length },
    ip: clientIp(req),
  });
  bumpVote();

  return NextResponse.json({ ok: true, picks });
}

export const POST = guard(handlePOST);
