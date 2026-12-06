import Link from "next/link";
import { redirect } from "next/navigation";
import { CutHeadline } from "@/components/brand/CutHeadline";
import { Logo } from "@/components/brand/Logo";
import { SystemLine } from "@/components/brand/Tag";
import { DataRain } from "@/components/brand/Decor";
import { EbSignIn } from "@/components/eb/EbSignIn";
import { getEbSession } from "@/lib/session";
import { conference } from "@/lib/settings";

export const instant = false;
export const metadata = { title: "Executive Board — KASMUN REVIVED" };

export default async function EbLogin() {
  if (await getEbSession()) redirect("/eb/insights");
  const conf = await conference();

  return (
    <main id="main" className="relative min-h-dvh overflow-hidden px-6 py-10 sm:px-10">
      <DataRain className="right-10 top-24 hidden lg:flex" seed={41} />

      <header className="relative z-10 flex items-center justify-between gap-6">
        <Link href="/" aria-label={`${conf.name} home`}>
          <Logo width={200} />
        </Link>
      </header>

      <div className="relative z-10 mx-auto mt-[10vh] max-w-md pb-24">
        <CutHeadline lines={["BOARD"]} size="clamp(48px, 13vw, 96px)" hairlines label="restricted" bleed="12px" />
        <SystemLine className="mt-6">executive board only.</SystemLine>

        <div className="panel mt-8 p-6">
          <EbSignIn />
        </div>
      </div>
    </main>
  );
}
