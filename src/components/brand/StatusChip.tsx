import type { WindowState } from "@/lib/types";

/* The previous site's chip, re-labelled for application windows. The dot colours
   are the same four states, so the two sites read identically. */
const CHIP: Record<WindowState, { status: string; label: string; sr: string }> = {
  open:    { status: "online",    label: "open",         sr: "applications are open" },
  soon:    { status: "loading",   label: "opens soon",   sr: "applications open soon" },
  closing: { status: "rebooting", label: "closing soon", sr: "applications close soon" },
  closed:  { status: "offline",   label: "closed",       sr: "applications are closed" },
};

export function StatusChip({ state, className = "" }: { state: WindowState | null; className?: string }) {
  if (!state) return <span className={`chip skeleton ${className}`} style={{ width: 130, height: 34 }} aria-hidden="true" />;
  const c = CHIP[state];
  return (
    <span className={`chip t-label ${className}`} data-status={c.status} role="status">
      <span className="dot" aria-hidden="true" />
      <span aria-hidden="true">{c.label}</span>
      <span className="sr-only">{c.sr}</span>
    </span>
  );
}
