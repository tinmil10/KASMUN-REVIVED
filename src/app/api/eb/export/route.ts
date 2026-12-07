import { NextResponse } from "next/server";
import { getEbSession } from "@/lib/session";
import { rolesFor } from "@/lib/access";
import { exportSheets, toCsv, toTsv } from "@/lib/exports";
import { log } from "@/lib/audit";
import { ROLES, type Role } from "@/lib/forms";

/* The applications as a file.
 *
 * Behind the board's own session, like every other page that can see an
 * application. There is no token in a url here on purpose: a link that works
 * without signing in is a link that works for whoever it is forwarded to, and
 * these are people's phone numbers and allergies. */

export async function GET(req: Request) {
  const me = await getEbSession();
  if (!me) return NextResponse.json({ error: "sign in first" }, { status: 401 });

  const url = new URL(req.url);
  const raw = url.searchParams.get("role");
  /* One file is one role, because the six forms do not share their columns.
     Which roles are on offer is the member's department, so a url typed by
     hand cannot pull down another department's applicants. */
  const mine = rolesFor(me.tier);
  const asked = raw && ROLES.includes(raw as Role) ? (raw as Role) : mine[0];
  if (!asked || !mine.includes(asked)) {
    return NextResponse.json({ error: "not allowed" }, { status: 403 });
  }
  const role: Role = asked;
  const tsv = url.searchParams.get("format") === "tsv";

  const [sheet] = await exportSheets([role]);
  if (!sheet) return NextResponse.json({ error: "nothing to export" }, { status: 404 });

  await log(me.email, "applications.exported", {
    detail: { role, format: tsv ? "tsv" : "csv", rows: sheet.rows.length },
  });

  /* TSV goes back as plain text for the copy button to put on the clipboard.
     CSV is a download, named for the role and the day so a board member with
     three of them in their downloads folder can tell them apart. */
  if (tsv) {
    return new NextResponse(toTsv(sheet), {
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }

  const day = new Date().toISOString().slice(0, 10);
  return new NextResponse(toCsv(sheet), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="kasmun-${sheet.title}-${day}.csv"`,
      "cache-control": "no-store",
    },
  });
}
