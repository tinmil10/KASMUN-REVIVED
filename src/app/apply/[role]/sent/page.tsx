import Link from "next/link";
import { notFound } from "next/navigation";
import { CutHeadline } from "@/components/brand/CutHeadline";
import { Logo } from "@/components/brand/Logo";
import { SystemLine, Tag } from "@/components/brand/Tag";
import { BootBar } from "@/components/brand/BootBar";
import { ROLES, ROLE_INFO, type Role } from "@/lib/forms";
import { conference } from "@/lib/settings";

export async function generateStaticParams() {
  return ROLES.map((role) => ({ role }));
}

export default async function Sent({ params }: { params: Promise<{ role: string }> }) {
  const { role: raw } = await params;
  if (!ROLES.includes(raw as Role)) notFound();
  const role = raw as Role;
  const conf = await conference();

  return (
    <main id="main" className="relative min-h-dvh px-6 py-10 sm:px-10">
      <header className="flex items-center justify-between gap-6">
        <Link href="/" aria-label={`${conf.name} home`}>
          <Logo width={200} />
        </Link>
      </header>

      <div className="mx-auto mt-[14vh] max-w-2xl pb-20">
        <Tag tone="green">received</Tag>
        <CutHeadline lines={["YOU'RE", "IN THE", "QUEUE"]} size="clamp(48px, 10vw, 92px)" className="mt-6" />

        <SystemLine className="mt-8">
          your {ROLE_INFO[role].label.toLowerCase()} application is with the executive board.
        </SystemLine>

        <div className="panel mt-8 flex flex-col gap-4 p-6">
          <BootBar value={0.34} label="application progress" />
          <ol className="t-system flex flex-col gap-2 text-sm text-white/70">
            <li><span className="text-gold">01</span> &nbsp;application received</li>
            <li><span className="text-white/35">02</span> &nbsp;reviewed by the board</li>
            <li><span className="text-white/35">03</span> &nbsp;decision and your reference code, by email</li>
            <li><span className="text-white/35">04</span> &nbsp;sign in here with that code to pay and see your allocation</li>
          </ol>
        </div>

        <SystemLine className="mt-8 text-sm text-white/55">
          keep an eye on the inbox you gave us{conf.contactEmail ? `, and write to ${conf.contactEmail} if anything looks wrong` : ""}.
        </SystemLine>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/" className="btn btn-ghost">back to hq</Link>
          <Link href="/apply" className="btn btn-ghost">apply for another role</Link>
        </div>
      </div>
    </main>
  );
}
