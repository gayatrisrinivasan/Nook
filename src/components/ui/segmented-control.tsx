import type { CSSProperties } from "react";
import { Icon, type IconName } from "./icon";

export type SegmentOption = { value: string; label: string; icon?: IconName };

export function SegmentedControl({
  options,
  value,
  onChange,
  size = "md",
  fullWidth,
  style,
}: {
  options: SegmentOption[];
  value: string;
  onChange?: (value: string) => void;
  size?: "sm" | "md";
  fullWidth?: boolean;
  style?: CSSProperties;
}) {
  const h = size === "sm" ? 36 : 44;
  return (
    <div
      role="tablist"
      style={{
        display: fullWidth ? "flex" : "inline-flex",
        padding: 4,
        gap: 4,
        borderRadius: "var(--radius-pill)",
        background: "var(--surface-inset)",
        ...style,
      }}
    >
      {options.map((opt) => {
        const on = opt.value === value;
        return (
          <button
            key={opt.value}
            role="tab"
            aria-selected={on}
            type="button"
            onClick={() => onChange?.(opt.value)}
            style={{
              flex: fullWidth ? 1 : "none",
              height: h - 8,
              padding: "0 16px",
              border: 0,
              borderRadius: "var(--radius-pill)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              background: on ? "var(--surface-card)" : "transparent",
              boxShadow: on ? "var(--shadow-thumb)" : "none",
              color: on ? "var(--text-primary)" : "var(--text-secondary)",
              fontSize: size === "sm" ? 13 : 14,
              fontWeight: 600,
              cursor: "pointer",
              transition: "background var(--dur-base) var(--ease-out), color var(--dur-base)",
            }}
          >
            {opt.icon && <Icon name={opt.icon} size={16} />}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
