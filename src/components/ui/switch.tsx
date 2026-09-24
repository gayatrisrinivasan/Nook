import type { CSSProperties } from "react";

export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled,
  style,
}: {
  checked: boolean;
  onChange?: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  style?: CSSProperties;
}) {
  const track = (
    <button
      type="button"
      role="switch"
      aria-checked={!!checked}
      disabled={disabled}
      onClick={() => onChange?.(!checked)}
      style={{
        width: 46,
        height: 28,
        flex: "none",
        borderRadius: 999,
        border: 0,
        padding: 3,
        cursor: "pointer",
        background: checked ? "var(--surface-inverse)" : "var(--stone-300)",
        opacity: disabled ? 0.4 : 1,
        transition: "background var(--dur-base) var(--ease-out)",
      }}
    >
      <span
        style={{
          display: "block",
          width: 22,
          height: 22,
          borderRadius: "50%",
          background: "#fff",
          boxShadow: "var(--shadow-thumb)",
          transform: checked ? "translateX(18px)" : "none",
          transition: "transform var(--dur-base) var(--ease-out)",
        }}
      />
    </button>
  );
  if (!label) return track;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16, justifyContent: "space-between", ...style }}>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 16, fontWeight: 500 }}>{label}</div>
        {description && <div style={{ fontSize: 14, color: "var(--text-secondary)" }}>{description}</div>}
      </div>
      {track}
    </div>
  );
}
