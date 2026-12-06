/* eslint-disable @next/next/no-img-element */
// The supplied SVG, never redrawn or recoloured. Full logo at 360px+, compact below.
// Clear space = half the cap height on every side (cap height ≈ 92.6% of the SVG height).
const RATIO = 864.85 / 4133.53;
const CAP = 0.926;

export function Logo({ width, className = "", priority = false }: { width: number; className?: string; priority?: boolean }) {
  const compact = width < 360;
  const w = Math.max(120, width);
  const h = w * RATIO;
  const pad = (h * CAP) / 2;
  return (
    <span className={`inline-block ${className}`} style={{ padding: pad }}>
      <img
        src={compact ? "/brand/logo-compact.svg" : "/brand/logo-primary.svg"}
        alt={compact ? "KAS MUN" : "KAS MUN Revived"}
        width={Math.round(w)}
        height={Math.round(h)}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        style={{ display: "block", width: w, height: h, maxWidth: "none" }}
      />
    </span>
  );
}

/** Full logo where there is room (≥ 400px viewport), compact on the smallest phones. */
export function ResponsiveLogo({ full = 380, compact = 200, priority = false }: { full?: number; compact?: number; priority?: boolean }) {
  return (
    <>
      <span className="max-[419px]:hidden">
        <Logo width={Math.max(360, full)} priority={priority} />
      </span>
      <span className="min-[420px]:hidden">
        <Logo width={Math.min(359, compact)} priority={priority} />
      </span>
    </>
  );
}
