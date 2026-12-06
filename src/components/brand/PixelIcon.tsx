import { iconRects } from "@/lib/icons";

export function PixelIcon({ name, size = 44, color = "#fff", className = "", title }: { name: string; size?: number; color?: string; className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 11 11"
      width={size}
      height={size}
      className={className}
      shapeRendering="crispEdges"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {iconRects(name).map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x + 0.06} y={y + 0.06} width={0.88} height={0.88} fill={color} />
      ))}
    </svg>
  );
}
