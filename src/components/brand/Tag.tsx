export function Tag({ children, tone = "gold", className = "" }: { children: React.ReactNode; tone?: "gold" | "pink" | "green"; className?: string }) {
  return <span className={`tag tag-${tone} t-label ${className}`}>{children}</span>;
}

export function Cursor() {
  return <span className="cursor" aria-hidden="true" />;
}

export function SystemLine({ children, cursor = false, className = "" }: { children: React.ReactNode; cursor?: boolean; className?: string }) {
  return (
    <p className={`t-system ${className}`}>
      {children}
      {cursor && <Cursor />}
    </p>
  );
}
