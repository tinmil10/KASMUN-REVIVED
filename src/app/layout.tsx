import type { Metadata, Viewport } from "next";
import { Exo_2, Michroma, Oxanium } from "next/font/google";
import "./globals.css";

/* Blanka, RQND and Neo Tech were never supplied as web fonts, so the vote site
   stands in free faces with the same roles and proportions. The same three are
   used here, deliberately, so the two sites are one identity rather than two
   near-misses. Swap these three lines if the real files arrive. */
const blanka = Oxanium({ variable: "--font-blanka", subsets: ["latin"], weight: ["800"], display: "swap" });
const rqnd = Michroma({ variable: "--font-rqnd", subsets: ["latin"], weight: "400", display: "swap" });
const neotech = Exo_2({ variable: "--font-neotech", subsets: ["latin"], weight: ["300", "400", "600"], display: "swap" });

export const metadata: Metadata = {
  title: "KASMUN REVIVED",
  description: "The committees come back. Vote, apply, and take your place at KASMUN REVIVED.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#260bcf",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${blanka.variable} ${rqnd.variable} ${neotech.variable}`} suppressHydrationWarning>
      <body>
        <a href="#main" className="sr-only-focusable btn btn-gold absolute left-4 top-4 z-50">
          skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
