import type { CSSProperties } from "react";
import { Icon, type IconName } from "./icon";

export function Toast({
  message,
  icon = "check",
  style,
}: {
  message: string;
  icon?: IconName;
  style?: CSSProperties;
}) {
  return (
    <div
      role="status"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 12,
        minHeight: 48,
        padding: "0 16px",
        maxWidth: "100%",
        borderRadius: 999,
        background: "var(--surface-inverse)",
        color: "var(--text-inverse)",
        boxShadow: "var(--shadow-float)",
        fontSize: 15,
        fontWeight: 500,
        ...style,
      }}
    >
      {icon && <Icon name={icon} size={18} />}
      <span style={{ flex: 1, minWidth: 0 }}>{message}</span>
    </div>
  );
}
