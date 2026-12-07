import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/brand/Logo";
import { getEbSession } from "@/lib/session";
import { TIER_INFO, canConference, canMoney, canSite } from "@/lib/access";
import { signOut } from "@/app/eb/actions";

export const instant = false;

/* Everyone on the board gets the first four: their own department's numbers,
   queue, accepted people and export. The rest is by what the tier may do. */
const NAV = [
  { href: "/eb/insights", label: "insights" },
  { href: "/eb/queue", label: "queue" },
  { href: "/eb/people", label: "accepted" },
  { href: "/eb/export", label: "export" },
];

const CONFERENCE_NAV = [
  { href: "/eb/committees", label: "committees" },
  { href: "/eb/settings", label: "settings" },
];

const SUPER_NAV = [
  { href: "/eb/roster", label: "board" },
  { href: "/eb/log", label: "log" },
];

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const me = await getEbSession();
  if (!me) redirect("/eb");

  /* Settings is drawn for finance as well, because the fees live there and
     finance owns them — the page itself only shows the sections the tier may
     actually edit. */
  const nav = [
    ...NAV,
    ...(canConference(me.tier) ? CONFERENCE_NAV : canMoney(me.tier) ? [{ href: "/eb/settings", label: "settings" }] : []),
    ...(canSite(me.tier) ? SUPER_NAV : []),
  ];

  return (
    <div className="min-h-dvh">
      <header className="border-b border-lilac/20 px-6 py-4 sm:px-10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <Link href="/eb/insights" aria-label="board home">
            <Logo width={170} />
          </Link>
          <nav className="flex flex-wrap items-center gap-1">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} className="t-label rounded px-3 py-2 text-[11px] text-white/75 hover:bg-white/8 hover:text-white">
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <span className="t-system text-xs text-white/50">
              {me.name}
              <span className="ml-2 text-gold">{TIER_INFO[me.tier]?.label ?? me.tier}</span>
            </span>
            <form action={signOut}>
              <button type="submit" className="t-label text-[11px] text-pink">out</button>
            </form>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-6 py-10 sm:px-10">{children}</main>
    </div>
  );
}
