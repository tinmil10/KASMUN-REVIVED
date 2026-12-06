import "server-only";
import { db } from "@/lib/supabase/server";
import { hasDb } from "@/lib/env.server";
import { ROLES, type Role } from "@/lib/forms";
import type { AppStatus } from "@/lib/types";

/* One read of the applications and payments tables, counted in memory.
   The board's numbers are in the hundreds, not the millions, so a single
   select beats a dozen round trips and keeps every figure from the same
   instant — a dashboard whose totals disagree with its own breakdown is
   worse than no dashboard. */

export type Insights = {
  total: number;
  byRole: Record<Role, number>;
  byStatus: Record<AppStatus, number>;
  decided: number;
  accepted: number;
  acceptRate: number | null;
  byAi: number;
  byBoard: number;
  scored: number;
  medianScore: number | null;
  awaitingReview: number;
  /** Applications per day, oldest first, for the last 30 days. */
  daily: { day: string; n: number }[];
  topSchools: { school: string; n: number }[];
  money: {
    currency: string;
    expectedMinor: number;
    collectedMinor: number;
    due: number; submitted: number; paid: number; waived: number;
    unpriced: number;
  };
  codes: { issued: number; used: number };
  ballots: number;
};

const EMPTY_ROLES = () => Object.fromEntries(ROLES.map((r) => [r, 0])) as Record<Role, number>;
const STATUSES: AppStatus[] = ["submitted", "under_review", "accepted", "rejected", "waitlisted", "withdrawn"];

export async function insights(): Promise<Insights | null> {
  if (!hasDb()) return null;

  const [apps, pays, codes, ballots] = await Promise.all([
    db().from("applications").select("role, status, school, ai_score, decided_by, decided_at, created_at"),
    db().from("payments").select("status, amount_minor, currency"),
    db().from("access_codes").select("used_at"),
    db().from("ballots").select("id", { count: "exact", head: true }),
  ]);

  type Row = {
    role: Role; status: AppStatus; school: string | null;
    ai_score: number | null; decided_by: string | null;
    decided_at: string | null; created_at: string;
  };
  const rows = (apps.data ?? []) as Row[];

  const byRole = EMPTY_ROLES();
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<AppStatus, number>;
  const schools = new Map<string, number>();
  const scores: number[] = [];
  let byAi = 0, byBoard = 0;

  for (const r of rows) {
    if (r.role in byRole) byRole[r.role]++;
    if (r.status in byStatus) byStatus[r.status]++;
    if (typeof r.ai_score === "number") scores.push(r.ai_score);
    if (r.decided_at) { if (r.decided_by === "ai") byAi++; else byBoard++; }
    const school = (r.school ?? "").trim();
    if (school) schools.set(school, (schools.get(school) ?? 0) + 1);
  }

  scores.sort((a, b) => a - b);
  const medianScore = scores.length
    ? scores.length % 2
      ? scores[(scores.length - 1) / 2]!
      : Math.round((scores[scores.length / 2 - 1]! + scores[scores.length / 2]!) / 2)
    : null;

  // Thirty dated buckets, so a quiet day is a gap in the chart and not a
  // missing bar that shifts everything after it.
  const day = 24 * 60 * 60 * 1000;
  const midnight = new Date(); midnight.setHours(0, 0, 0, 0);
  const daily = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(midnight.getTime() - (29 - i) * day);
    return { day: d.toISOString().slice(0, 10), n: 0 };
  });
  const index = new Map(daily.map((d, i) => [d.day, i]));
  for (const r of rows) {
    const k = r.created_at.slice(0, 10);
    const i = index.get(k);
    if (i !== undefined) daily[i]!.n++;
  }

  const payRows = (pays.data ?? []) as { status: string; amount_minor: number | null; currency: string }[];
  const money = {
    currency: payRows[0]?.currency ?? "SAR",
    expectedMinor: 0, collectedMinor: 0,
    due: 0, submitted: 0, paid: 0, waived: 0, unpriced: 0,
  };
  for (const p of payRows) {
    const amount = p.amount_minor ?? 0;
    if (!p.amount_minor) money.unpriced++;
    if (p.status === "waived" || p.status === "refunded") { money.waived++; continue; }
    money.expectedMinor += amount;
    if (p.status === "paid") { money.collectedMinor += amount; money.paid++; }
    else if (p.status === "submitted") money.submitted++;
    else money.due++;
  }

  const codeRows = (codes.data ?? []) as { used_at: string | null }[];
  const decided = byAi + byBoard;

  return {
    total: rows.length,
    byRole, byStatus,
    decided,
    accepted: byStatus.accepted,
    acceptRate: decided ? Math.round((byStatus.accepted / decided) * 100) : null,
    byAi, byBoard,
    scored: scores.length,
    medianScore,
    awaitingReview: byStatus.submitted + byStatus.under_review,
    daily,
    topSchools: [...schools.entries()]
      .map(([school, n]) => ({ school, n }))
      .sort((a, b) => b.n - a.n || a.school.localeCompare(b.school))
      .slice(0, 8),
    money,
    codes: { issued: codeRows.length, used: codeRows.filter((c) => c.used_at).length },
    ballots: ballots.count ?? 0,
  };
}
