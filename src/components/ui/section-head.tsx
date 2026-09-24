import type { ReactNode } from "react";
import { Button } from "./button";

/** Section title with an optional trailing action, e.g. "Recent activity — See all". */
export function SectionHead({
  title,
  action,
  href,
  onAction,
  children,
}: {
  title: ReactNode;
  action?: string;
  href?: string;
  onAction?: () => void;
  children?: ReactNode;
}) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 36 }}>
      <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600, letterSpacing: "-0.01em" }}>{title}</h2>
      {children}
      {action && (
        <Button variant="outline" size="sm" href={href} onClick={onAction}>
          {action}
        </Button>
      )}
    </div>
  );
}
