import { redirect } from "next/navigation";
import { CutHeadline } from "@/components/brand/CutHeadline";
import { Tag } from "@/components/brand/Tag";
import { db } from "@/lib/supabase/server";
import { hasDb } from "@/lib/env.server";
import { getEbSession } from "@/lib/session";
import { setMemberActive } from "@/app/eb/actions";
import { AddMember, ResetPassword } from "@/components/eb/RosterForms";
import { TIER_INFO, asTier, canSite, type EbTier } from "@/lib/access";

type Member = {
  id: string; name: string; email: string; department: string | null;
  tier: EbTier; active: boolean; password_hash: string; last_login_at: string | null;
};

export default async function Roster() {
  const me = await getEbSession();
  if (!me || !canSite(me.tier)) redirect("/eb/queue");

  let members: Member[] = [];
  if (hasDb()) {
    const { data } = await db()
      .from("eb_members")
      .select("id, name, email, department, tier, active, password_hash, last_login_at")
      .order("tier", { ascending: false })
      .order("name");
    members = (data ?? []) as Member[];
  }

  return (
    <>
      <CutHeadline lines={["BOARD"]} size="clamp(40px, 7vw, 64px)" />

      <section className="panel mt-8 p-6">
        <h2 className="t-label mb-4 text-[12px] text-gold">add someone</h2>
        <AddMember />
        <p className="t-system mt-3 text-xs text-white/45">
          you choose the password here — at least 10 characters — and pass it to them yourself. there is no
          sign-up: an email on this list cannot be signed into until you have given it a password, so adding
          someone is never a door left open. you can change it any time below.
        </p>
      </section>

      <ul className="mt-8 flex flex-col gap-3">
        {members.map((m) => (
          <li key={m.id} className="panel flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex flex-col gap-1">
              <span className="t-system t-keepcase flex flex-wrap items-center gap-3">
                {m.name}
                <Tag tone={m.tier === "super" ? "gold" : "pink"}>{TIER_INFO[asTier(m.tier)].label}</Tag>
                {!m.password_hash && <Tag tone="pink">no password yet</Tag>}
                {!m.active && <span className="t-label text-[10px] text-white/40">disabled</span>}
              </span>
              <span className="t-system t-keepcase text-xs text-white/45">
                {TIER_INFO[asTier(m.tier)].blurb}
                {" · "}
                {m.email}
                {m.department ? ` · ${m.department}` : ""}
                {m.last_login_at ? ` · last in ${new Date(m.last_login_at).toLocaleDateString()}` : " · never signed in"}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ResetPassword id={m.id} name={m.name} />
              <form action={setMemberActive}>
                <input type="hidden" name="id" value={m.id} />
                <input type="hidden" name="active" value={String(!m.active)} />
                <button className="t-label text-[10px] text-pink">{m.active ? "disable" : "enable"}</button>
              </form>
            </div>
          </li>
        ))}
      </ul>

      <p className="t-system mt-6 text-xs text-white/40">
        typing a new password and pressing <span className="text-white/60">set</span> replaces theirs
        immediately — tell them the new one. a password cannot be cleared from here, because an account
        with none can never be signed into. the last active super-admin cannot be disabled or demoted —
        the database refuses it, so the board cannot lock itself out.
      </p>
    </>
  );
}
