import type { CSSProperties } from "react";

// Deterministic pseudo-random, so server and client render the same texture.
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** Lilac signal rings, off the edge of the frame (25–35%). */
export function SignalRings({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/brand/signal-rings.svg" alt="" aria-hidden="true" className={`pointer-events-none absolute select-none ${className}`} style={{ opacity: 0.85, ...style }} />
  );
}

/** Columns of 0 and 1, fading down. Quiet texture, kept under 35%. */
export function DataRain({ cols = 9, rows = 14, seed = 7, className = "" }: { cols?: number; rows?: number; seed?: number; className?: string }) {
  const r = rng(seed);
  const columns = Array.from({ length: cols }, () => {
    const len = 4 + Math.floor(r() * (rows - 4));
    const offset = Math.floor(r() * 4);
    return { offset, digits: Array.from({ length: len }, () => (r() > 0.5 ? "1" : "0")) };
  });
  return (
    <div aria-hidden="true" className={`rain pointer-events-none absolute flex gap-[1.1em] t-system text-lilac select-none ${className}`} style={{ opacity: 0.3, fontSize: 13 }}>
      {columns.map((c, i) => (
        <div key={i} style={{ paddingTop: `${c.offset * 1.25}em`, maskImage: "linear-gradient(to bottom, #000, transparent)", WebkitMaskImage: "linear-gradient(to bottom, #000, transparent)" }}>
          {c.digits.map((d, j) => (
            <span key={j}>{d}</span>
          ))}
        </div>
      ))}
    </div>
  );
}

const PX = ["#ffc646", "#ffffff", "#9c8cff", "#ff3d7f"];

/** Pixel cluster assembling out of one corner. Never place it behind text. */
export function PixelCluster({ corner = "bottom-left", size = 14, gap = 4, cols = 10, rows = 8, seed = 3, animate = true, palette = PX, className = "" }: { corner?: "bottom-left" | "bottom-right" | "top-right"; size?: number; gap?: number; cols?: number; rows?: number; seed?: number; animate?: boolean; palette?: string[]; className?: string }) {
  const r = rng(seed);
  const cells: { x: number; y: number; c: string; d: number }[] = [];
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      // density falls off with distance from the corner
      const dist = Math.hypot(x / cols, y / rows);
      if (r() < 0.95 - dist * 0.85) cells.push({ x, y, c: palette[Math.floor(r() * palette.length)], d: Math.round(dist * 700 + r() * 120) });
    }
  const step = size + gap;
  const w = cols * step;
  const h = rows * step;
  const pos: CSSProperties =
    corner === "bottom-left" ? { left: 0, bottom: 0 } : corner === "bottom-right" ? { right: 0, bottom: 0 } : { right: 0, top: 0 };
  const fx = corner === "bottom-left" ? -30 : 30;
  const fy = corner === "top-right" ? -30 : 30;
  return (
    <svg aria-hidden="true" width={w} height={h} viewBox={`0 0 ${w} ${h}`} className={`pointer-events-none absolute ${className}`} style={pos} shapeRendering="crispEdges">
      {cells.map((p, i) => {
        const x = corner === "bottom-left" ? p.x * step : w - (p.x + 1) * step + gap;
        const y = corner === "top-right" ? p.y * step : h - (p.y + 1) * step + gap;
        return (
          <rect
            key={i}
            x={x}
            y={y}
            width={size}
            height={size}
            fill={p.c}
            className={animate ? "px" : undefined}
            style={animate ? ({ "--d": `${p.d}ms`, "--fx": `${fx}px`, "--fy": `${fy}px`, transformBox: "fill-box", transformOrigin: "center" } as CSSProperties) : undefined}
          />
        );
      })}
    </svg>
  );
}

/** The boot band from the brand kit, as a footer strip. */
export function BootBand({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`h-[34px] w-full ${className}`}
      style={{ backgroundImage: "url(/brand/boot-band.svg)", backgroundRepeat: "repeat-x", backgroundSize: "auto 34px", backgroundPosition: "left bottom" }}
    />
  );
}
