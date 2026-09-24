import type { CSSProperties } from "react";

/** Oversized centered amount entry — the focal point of the Add form. */
export function AmountField({
  value,
  onChange,
  currency = "₹",
  kind = "expense",
  label,
  placeholder = "0",
  autoFocus,
  style,
}: {
  value: string;
  onChange?: (value: string) => void;
  currency?: string;
  kind?: "income" | "expense";
  label?: string;
  placeholder?: string;
  autoFocus?: boolean;
  style?: CSSProperties;
}) {
  const color = !value ? "var(--text-tertiary)" : kind === "income" ? "var(--positive)" : "var(--text-primary)";
  return (
    <label style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, ...style }}>
      {label && <span style={{ fontSize: 14, color: "var(--text-secondary)" }}>{label}</span>}
      <span style={{ display: "flex", alignItems: "baseline", justifyContent: "center", gap: 4, maxWidth: "100%" }}>
        <span style={{ fontSize: 32, fontWeight: 500, color: "var(--text-tertiary)" }}>
          {kind === "income" ? "+" : ""}
          {currency}
        </span>
        <input
          inputMode="decimal"
          autoFocus={autoFocus}
          value={value || ""}
          placeholder={placeholder}
          onChange={(e) => onChange?.(e.target.value.replace(/[^0-9.]/g, ""))}
          size={Math.max(1, String(value || placeholder).length)}
          style={{
            border: 0,
            outline: 0,
            background: "transparent",
            padding: 0,
            minWidth: 0,
            maxWidth: "100%",
            fontFamily: "var(--font-sans)",
            fontSize: 56,
            fontWeight: 700,
            letterSpacing: "-0.035em",
            lineHeight: 1.05,
            fontVariantNumeric: "tabular-nums",
            color,
            caretColor: "var(--text-primary)",
            textAlign: "left",
          }}
        />
      </span>
    </label>
  );
}
