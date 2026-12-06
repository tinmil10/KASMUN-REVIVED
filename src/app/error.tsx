"use client";

import Link from "next/link";
import { useEffect } from "react";

/* Production hides the real message from the browser, so the useful thing to
   show is the digest (which matches the server log) and the one link that
   actually diagnoses the common cause: a half-configured deployment. */
export default function ErrorPage({
  error, reset,
}: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);

  return (
    <main id="main" className="grid min-h-dvh place-items-center px-6 py-16">
      <div className="panel w-full max-w-lg p-8">
        <span className="tag tag-pink t-label">something broke</span>
        <h1 className="t-label mt-6 text-[15px] leading-relaxed">this page did not load</h1>
        <p className="t-system mt-4 text-sm text-white/65">
          the error is on the server, not on your side. nothing you typed was lost by it.
        </p>
        {error.digest && (
          <p className="t-system t-keepcase mt-4 font-mono text-xs text-white/40">
            reference {error.digest}
          </p>
        )}
        <div className="mt-8 flex flex-wrap gap-3">
          <button onClick={reset} className="btn btn-gold">try again</button>
          <Link href="/" className="btn btn-ghost">start over</Link>
        </div>
        <p className="t-system mt-6 border-t border-lilac/15 pt-5 text-xs text-white/45">
          running this site?{" "}
          <a href="/api/health" className="text-gold underline decoration-dotted underline-offset-4">
            /api/health
          </a>{" "}
          says which setting is missing.
        </p>
      </div>
    </main>
  );
}
