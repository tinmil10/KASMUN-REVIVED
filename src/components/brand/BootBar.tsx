import type { CSSProperties } from "react";

/** Segmented gold boot bar. value is 0..1. */
export function BootBar({ value, segments = 12, height = 14, gap = 5, label, className = "" }: { value: number; segments?: number; height?: number; gap?: number; label?: string; className?: string }) {
  const on = Math.round(Math.min(1, Math.max(0, value)) * segments);
  return (
    <div
      className={`bootbar ${className}`}
      style={{ "--n": segments, "--h": `${height}px`, "--gap": `${gap}px` } as CSSProperties}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      aria-label={label}
    >
      {Array.from({ length: segments }, (_, i) => (
        <span key={i} data-on={i < on} />
      ))}
    </div>
  );
}
