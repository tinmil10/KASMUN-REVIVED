import { redirect } from "next/navigation";
import { CutHeadline } from "@/components/brand/CutHeadline";
import { committees } from "@/lib/data";
import { getEbSession } from "@/lib/session";
import { canConference } from "@/lib/access";
import { saveCommittees } from "@/app/eb/actions";

export default async function Committees() {
  // The committee list is the conference's, not a department's.
  const me = await getEbSession();
  if (!me || !canConference(me.tier)) redirect("/eb/queue");

  const coms = await committees();
  const text = coms.map((c) => (c.blurb ? `${c.name} — ${c.blurb}` : c.name)).join("\n");

  return (
    <>
      <CutHeadline lines={["COMMITTEES"]} size="clamp(36px, 6vw, 60px)" />

      <p className="t-system mt-6 max-w-2xl text-sm text-white/70">
        the conference&rsquo;s committees, one per line — this is the list the delegate and chair forms offer. a dash after the name adds a description:
        <br />
        <span className="t-keepcase text-white/50">UNSC — the security council, crisis format</span>
      </p>

      <form action={saveCommittees} className="mt-8 flex flex-col gap-4">
        <label htmlFor="committees" className="t-label text-[11px] text-lilac">the list</label>
        <textarea
          id="committees"
          name="committees"
          rows={16}
          defaultValue={text}
          placeholder={"UNSC — the security council\nWHO — world health organization\nDISEC — disarmament and international security"}
          className="field t-keepcase font-mono"
        />
        <p className="t-system text-xs text-white/45">
          removing a line hides that committee from new forms. it is never deleted, so anyone already allocated
          to it keeps their allocation.
        </p>
        <button className="btn btn-gold self-start">save the list</button>
      </form>

      <p className="t-system mt-8 text-sm text-white/55">
        {coms.length ? `${coms.length} live` : "no committees yet — the forms show a placeholder until there are."}
      </p>
    </>
  );
}
