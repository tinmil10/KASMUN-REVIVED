import "server-only";
import { db } from "@/lib/supabase/server";
import { hasDb } from "@/lib/env.server";
import { ROLES, questionsOf, type Role } from "@/lib/forms";

/* Applications as a table.
 *
 * One table per role, because the six forms ask different questions and a
 * single sheet with the union of every column is mostly empty cells. The
 * columns are the form's own questions in the order they were asked, so a
 * sheet reads top to bottom the same way the application did.
 *
 * Everything here is a string. A spreadsheet will decide for itself that
 * "07/12" is a date; our job is only to not lose anything on the way. */

export type Sheet = { role: Role; title: string; headers: string[]; rows: string[][] };

type Row = {
  id: string;
  role: Role;
  status: string;
  full_name: string;
  email: string;
  phone: string | null;
  school: string | null;
  answers: Record<string, string | string[]> | null;
  files: { qid: string; name: string }[] | null;
  committee_prefs: string[] | null;
  ai_verdict: string | null;
  decided_by: string | null;
  decided_at: string | null;
  created_at: string;
};

const CORE = ["submitted", "status", "decided by", "decided at", "checker", "payment"];

/** A table per role, in the order the roles are listed on the site.
    `only` is the caller's allowed roles — never a default of "all", so a
    forgotten argument exports nothing rather than everything. */
export async function exportSheets(only: readonly Role[]): Promise<Sheet[]> {
  if (!hasDb()) return [];

  const roles = ROLES.filter((r) => only.includes(r));
  if (!roles.length) return [];

  const [apps, pays, coms] = await Promise.all([
    db()
      .from("applications")
      .select("id, role, status, full_name, email, phone, school, answers, files, committee_prefs, ai_verdict, decided_by, decided_at, created_at")
      .in("role", roles)
      .order("created_at", { ascending: true }),
    db().from("payments").select("application_id, status"),
    db().from("committees").select("slug, name"),
  ]);

  const rows = (apps.data ?? []) as Row[];
  const payment = new Map((pays.data ?? []).map((p) => [p.application_id as string, p.status as string]));
  const names = new Map((coms.data ?? []).map((c) => [c.slug as string, c.name as string]));

  return roles.map((role) => {
    const qs = questionsOf(role);
    const asked = qs.filter((q) => q.type !== "file");

    return {
      role,
      title: role,
      headers: [...CORE, ...asked.map((q) => q.q), "files"],
      rows: rows
        .filter((r) => r.role === role)
        .map((r) => {
          const a = r.answers ?? {};
          const answered = asked.map((q) => {
            const v = a[q.id];
            // The committee question stores slugs; a board reading this wants
            // the names it typed into the panel, not "unsc, who, ieic".
            if (q.type === "committees") {
              return (Array.isArray(v) ? v : r.committee_prefs ?? [])
                .map((s) => names.get(s) ?? s)
                .join(", ");
            }
            if (q.type === "checkbox") return v === "yes" ? "yes" : "";
            return Array.isArray(v) ? v.join(", ") : String(v ?? "");
          });

          return [
            r.created_at,
            r.status,
            r.decided_by ?? "",
            r.decided_at ?? "",
            r.ai_verdict ?? "",
            payment.get(r.id) ?? "",
            ...answered,
            (r.files ?? []).map((f) => f.name).join(", "),
          ];
        }),
    };
  });
}

/* --------------------------------------------------------------- text ----
   A cell starting with =, +, - or @ is a formula to a spreadsheet, and an
   application that answers "=cmd|..." should not become one when the board
   opens the file. Prefixing a single quote keeps the text and kills the
   formula; sheets strips the quote again on display. */
function safe(cell: string): string {
  const s = cell ?? "";
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
}

export function toCsv(sheet: Sheet): string {
  const line = (cells: string[]) =>
    cells.map((c) => `"${safe(c).replaceAll('"', '""')}"`).join(",");
  // A BOM, so Excel opens the Arabic in the booth answers as UTF-8 rather
  // than as mojibake. Google Sheets ignores it.
  return "﻿" + [line(sheet.headers), ...sheet.rows.map(line)].join("\r\n") + "\r\n";
}

/** Tab-separated, for pasting straight into an open sheet. */
export function toTsv(sheet: Sheet): string {
  const clean = (c: string) => safe(c).replaceAll("\t", " ").replaceAll(/\r?\n/g, " ");
  return [sheet.headers, ...sheet.rows].map((cells) => cells.map(clean).join("\t")).join("\n");
}

export function sheetValues(sheet: Sheet): string[][] {
  return [sheet.headers, ...sheet.rows.map((r) => r.map(safe))];
}
