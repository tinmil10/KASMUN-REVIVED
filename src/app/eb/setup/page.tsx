import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CutHeadline } from "@/components/brand/CutHeadline";
import { Logo } from "@/components/brand/Logo";
import { SystemLine } from "@/components/brand/Tag";
import { EbSetup } from "@/components/eb/EbSetup";
import { boardNeedsSetup } from "@/app/eb/actions";

export const instant = false;
export const metadata = { title: "Set up the board — KASMUN REVIVED" };

/* Exists only while nobody on the board has a password. The first admin sets
   theirs here, and from that moment this page is gone: every later account is
   given its password by that admin on /eb/roster. */
export default async function Setup() {
  await connection();
  if (!(await boardNeedsSetup())) notFound();

  return (
    <main id="main" className="relative min-h-dvh overflow-hidden px-6 py-10 sm:px-10">
      <header className="relative z-10">
        <Logo width={200} />
      </header>

      <div className="relative z-10 mx-auto mt-[10vh] max-w-md pb-24">
        <CutHeadline lines={["SET UP"]} size="clamp(44px, 12vw, 88px)" hairlines label="once" bleed="12px" />
        <SystemLine className="mt-6">the board has no password yet.</SystemLine>

        <div className="panel mt-8 p-6">
          <EbSetup />
          <p className="t-system mt-6 text-xs text-white/40">
            this page works once. the moment a password is set it stops existing, and everyone else on the
            board gets theirs from you, on the roster page. do this now rather than later.
          </p>
        </div>
      </div>
    </main>
  );
}
