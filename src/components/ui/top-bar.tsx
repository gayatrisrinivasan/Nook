import type { CSSProperties, ReactNode } from "react";
import { IconButton } from "./icon-button";

/** Page header: optional back button, title (or greeting + title), trailing actions. */
export function TopBar({
  title,
  eyebrow,
  onBack,
  actions,
  centered,
  style,
}: {
  title: ReactNode;
  eyebrow?: ReactNode;
  onBack?: () => void;
  actions?: ReactNode;
  centered?: boolean;
  style?: CSSProperties;
}) {
  return (
    <header style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 56, ...style }}>
      {onBack && <IconButton icon="chevron-left" label="Back" onClick={onBack} />}
      <div style={{ flex: 1, minWidth: 0, textAlign: centered ? "center" : "left" }}>
        {eyebrow && <div style={{ fontSize: 14, color: "var(--text-secondary)" }}>{eyebrow}</div>}
        <div
          style={{
            fontSize: eyebrow ? 22 : 20,
            fontWeight: 600,
            letterSpacing: "-0.015em",
            lineHeight: 1.25,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {title}
        </div>
      </div>
      {actions && <div style={{ display: "flex", gap: 8, flex: "none" }}>{actions}</div>}
      {centered && onBack && !actions && <span style={{ width: 44, flex: "none" }} />}
    </header>
  );
}
