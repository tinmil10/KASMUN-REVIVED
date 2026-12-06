"use client";

/* Replaces the root layout, so it carries its own html and body and cannot
   rely on the stylesheet's theme being applied. Kept deliberately plain. */
export default function GlobalError({
  error, reset,
}: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ background: "#260bcf", color: "#fff", fontFamily: "system-ui, sans-serif", margin: 0 }}>
        <main style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: "24px" }}>
          <div style={{ maxWidth: "32rem" }}>
            <p style={{ color: "#ff3d7f", letterSpacing: "0.3em", textTransform: "uppercase", fontSize: 12 }}>
              system down
            </p>
            <h1 style={{ fontSize: 28, lineHeight: 1.2, margin: "16px 0" }}>the site failed to start</h1>
            <p style={{ opacity: 0.7, lineHeight: 1.6 }}>
              this is a configuration or build problem rather than a page problem.
            </p>
            {error.digest && (
              <p style={{ opacity: 0.45, fontFamily: "monospace", fontSize: 12 }}>reference {error.digest}</p>
            )}
            <button
              onClick={reset}
              style={{ marginTop: 24, background: "#ffc646", color: "#0d0550", border: 0, borderRadius: 6,
                       padding: "14px 24px", letterSpacing: "0.3em", textTransform: "uppercase", fontSize: 12, cursor: "pointer" }}
            >
              try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
