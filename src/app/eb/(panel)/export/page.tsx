import { connection } from "next/server";
import { CutHeadline } from "@/components/brand/CutHeadline";
import { db } from "@/lib/supabase/server";
import { hasDb } from "@/lib/env.server";
import { ROLES, type Role } from "@/lib/forms";
import { myRoles } from "@/lib/session";
import { sheetsConfig, sheetUrl } from "@/lib/sheets";
import { PushToSheet, RoleExport } from "@/components/eb/ExportTools";

export const metadata = { title: "Export — KASMUN REVIVED" };

export default async function Export() {
  /* Reads the environment and counts rows, neither of which can be baked into
     a build: whether the sheet is connected changes the moment somebody adds
     the variables, and the counts change all day. */
  await connection();
  const cfg = sheetsConfig();
  const mine = await myRoles();
  const visible = ROLES.filter((r) => mine.includes(r));

  let counts = visible.map((role) => ({ role, count: 0 }));
  if (hasDb() && visible.length) {
    const { data } = await db().from("applications").select("role").in("role", visible);
    const tally = new Map<string, number>();
    for (const r of data ?? []) tally.set(r.role as string, (tally.get(r.role as string) ?? 0) + 1);
    counts = visible.map((role) => ({ role: role as Role, count: tally.get(role) ?? 0 }));
  }
  const total = counts.reduce((n, c) => n + c.count, 0);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <CutHeadline lines={["EXPORT"]} size="clamp(44px, 8vw, 72px)" />
        <p className="t-system text-sm text-white/55">
          {total} {total === 1 ? "application" : "applications"}
        </p>
      </div>

      <p className="t-system mt-6 max-w-2xl text-sm text-white/70">
        {visible.length === ROLES.length
          ? "one tab per role, the questions as columns, in the order the form asked them."
          : "your department's applications only, one tab per role, the questions as columns."}{" "}
        the tabs you write are replaced each time, so pressing it twice does not give you everybody twice,
        and tabs belonging to other departments are left alone.
      </p>

      <section className="panel mt-8 p-5 sm:p-6">
        <h2 className="t-label text-[12px] text-lilac">google sheets</h2>

        {cfg.ready ? (
          <div className="mt-4">
            <PushToSheet sheetUrl={sheetUrl(cfg.sheetId)} />
          </div>
        ) : (
          <>
            <p className="t-system mt-3 max-w-2xl text-sm text-white/70">
              not connected yet. it takes one google account and three values in vercel — never in a chat and
              never in the repository:
            </p>
            <ol className="mt-4 flex max-w-2xl flex-col gap-2">
              {[
                "in google cloud, make a project, turn on the google sheets api, and create a service account. download its json key.",
                "make the sheet you want this to write into, and share it with the service account's address as an editor. that address is in the json, and it ends in .iam.gserviceaccount.com.",
                "in vercel, under the project's environment variables, add GOOGLE_SERVICE_ACCOUNT_EMAIL (that address), GOOGLE_PRIVATE_KEY (the private_key from the json, pasted whole) and GOOGLE_SHEET_ID (the long id in the sheet's own url, between /d/ and /edit). redeploy.",
              ].map((step, i) => (
                <li key={i} className="flex gap-3">
                  <span className="t-label text-[11px] text-gold">{String(i + 1).padStart(2, "0")}</span>
                  <span className="t-system t-keepcase text-sm leading-relaxed text-white/70">{step}</span>
                </li>
              ))}
            </ol>
            <p className="t-system mt-4 text-xs text-white/45">
              missing: {[
                !cfg.email && "GOOGLE_SERVICE_ACCOUNT_EMAIL",
                !cfg.key && "GOOGLE_PRIVATE_KEY",
                !cfg.sheetId && "GOOGLE_SHEET_ID",
              ].filter(Boolean).join(" · ")}
            </p>
          </>
        )}
      </section>

      <section className="panel mt-6 p-5 sm:p-6">
        <h2 className="t-label text-[12px] text-lilac">or take it a role at a time</h2>
        <p className="t-system mt-3 max-w-2xl text-sm text-white/70">
          copy puts the whole table on your clipboard — open{" "}
          <a
            href="https://sheets.new"
            target="_blank"
            rel="noopener noreferrer"
            className="text-gold underline decoration-gold/50 underline-offset-2"
          >
            a blank sheet
          </a>{" "}
          and paste. csv downloads a file that excel and sheets both open.
        </p>
        <div className="mt-5">
          <RoleExport roles={counts} />
        </div>
      </section>

      <p className="t-system mt-8 max-w-2xl text-xs text-white/40">
        these are people&apos;s phone numbers, allergies and accessibility needs. a sheet you share is a sheet
        anyone with the link can read, so share it with the board and nobody else.
      </p>
    </>
  );
}
