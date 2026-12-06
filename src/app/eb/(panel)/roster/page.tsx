import { redirect } from "next/navigation";
import { CutHeadline } from "@/components/brand/CutHeadline";
import { Tag } from "@/components/brand/Tag";
import { db } from "@/lib/supabase/server";
import { hasDb } from "@/lib/env.server";
import { getEbSession } from "@/lib/session";
import { addMember, resetMemberPassword, setMemberActive } from "@/app/eb/actions";

type Member = {
  id: string; name: string; email: string; department: string | null;
  tier: "secretariat" | "super"; active: boolean; password_hash: string; last_login_at: string | null;
};

export default async function Roster() {
  const me = await getEbSession();
  if (me?.tier !== "super") redirect("/eb/queue");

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
        <form action={addMember} className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <label className="flex flex-col gap-1">
            <span className="t-label text-[10px] text-white/45">name</span>
            <input name="name" required className="field t-keepcase" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="t-label text-[10px] text-white/45">email</span>
            <input name="email" type="email" required className="field t-keepcase" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="t-label text-[10px] text-white/45">department</span>
            <input name="department" className="field t-keepcase" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="t-label text-[10px] text-white/45">access</span>
            <select name="tier" defaultValue="secretariat" className="field t-keepcase">
              <option value="secretariat">secretariat</option>
              <option value="super">super-admin</option>
            </select>
          </label>
          <button className="btn btn-gold">add</button>
        </form>
        <p className="t-system mt-3 text-xs text-white/45">
          no password is set here. they sign in with this email and choose their own password the first time.
        </p>
      </section>

      <ul className="mt-8 flex flex-col gap-3">
        {members.map((m) => (
          <li key={m.id} className="panel flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex flex-col gap-1">
              <span className="t-system t-keepcase flex flex-wrap items-center gap-3">
                {m.name}
                {m.tier === "super" && <Tag tone="gold">super</Tag>}
                {!m.password_hash && <Tag tone="pink">not claimed</Tag>}
                {!m.active && <span className="t-label text-[10px] text-white/40">disabled</span>}
              </span>
              <span className="t-system t-keepcase text-xs text-white/45">
                {m.email}
                {m.department ? ` · ${m.department}` : ""}
                {m.last_login_at ? ` · last in ${new Date(m.last_login_at).toLocaleDateString()}` : " · never signed in"}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <form action={resetMemberPassword}>
                <input type="hidden" name="id" value={m.id} />
                <button className="t-label text-[10px] text-white/60 hover:text-white">reset password</button>
              </form>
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
        the last active super-admin cannot be disabled or demoted — the database refuses it, so the board
        cannot lock itself out.
      </p>
    </>
  );
}
