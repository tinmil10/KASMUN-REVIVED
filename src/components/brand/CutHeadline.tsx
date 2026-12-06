import type { CSSProperties, ReactNode } from "react";

type Props = {
  lines: string[];
  /** Line breaks for phones (< 640px). Each line gets its own cut, so lines never wrap. */
  mobileLines?: string[];
  /** CSS font-size used with mobileLines on phones. */
  mobileSize?: string;
  /** CSS font-size for the display face; clamped to 48px minimum. */
  size?: string;
  as?: "h1" | "h2" | "p" | "div";
  hairlines?: boolean;
  /** Small pink label riding in the cut of the first line (counts as the layout's pink). */
  label?: string;
  color?: string;
  className?: string;
  scan?: boolean;
  /** How far the hairlines bleed past the container, to reach the frame edge. */
  bleed?: string;
  children?: ReactNode;
};

/** Headline with the brand's cut: one real transparent slot per line. */
export function CutHeadline({ lines, mobileLines, mobileSize, size = "clamp(48px, 13vw, 128px)", as = "h1", hairlines = false, label, color = "#fff", className = "", scan = false, bleed = "0px" }: Props) {
  const Tag = as;
  const rows = (ls: string[]) =>
    ls.map((line, i) => (
      <span key={i} className="cut-row" aria-hidden="true">
        <span className="cut">{line}</span>
        {hairlines && <span className="hairlines">{label && i === 0 && <span className="cut-label t-label">{label}</span>}</span>}
      </span>
    ));
  return (
    <Tag
      className={`t-display ${scan ? "scan" : ""} ${className}`}
      style={{ "--size": size, fontSize: `max(48px, ${size})`, color, "--bleed": bleed } as CSSProperties}
      aria-label={lines.join(" ")}
    >
      {mobileLines ? (
        <>
          <span className="block sm:hidden" style={mobileSize ? { fontSize: `max(48px, ${mobileSize})` } : undefined}>
            {rows(mobileLines)}
          </span>
          <span className="hidden sm:block">{rows(lines)}</span>
        </>
      ) : (
        rows(lines)
      )}
    </Tag>
  );
}
