import type { CSSProperties } from "react";
import { Amount } from "./amount";

/** Savings goal / budget progress. Turns amber past 85% and red past 100% when kind="budget". */
export function ProgressBar({
  value,
  max,
  label,
  kind = "goal",
  currency = "₹",
  showValues = true,
  style,
}: {
  value: number; // rupees
  max: number; // rupees
  label?: string;
  kind?: "goal" | "budget";
  currency?: string;
  showValues?: boolean;
  style?: CSSProperties;
}) {
  const pct = Math.min(100, (value / max) * 100);
  const over = value > max;
  const fill =
    kind === "budget"
      ? over
        ? "var(--negative)"
        : pct > 85
          ? "var(--warning)"
          : "var(--surface-inverse)"
      : pct >= 100
        ? "var(--positive)"
        : "var(--surface-inverse)";
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, minWidth: 0, ...style }}>
      {(label || showValues) && (
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "baseline", columnGap: 12, rowGap: 4 }}>
          {label && <span style={{ fontSize: 15, fontWeight: 500 }}>{label}</span>}
          {showValues && (
            <span style={{ display: "inline-flex", alignItems: "baseline", gap: 4, fontSize: 14, color: "var(--text-secondary)" }}>
              <Amount value={value} currency={currency} size="sm" style={{ color: "var(--text-primary)", fontWeight: 600 }} />
              <span>of</span>
              <Amount value={max} currency={currency} size="sm" muted />
            </span>
          )}
        </div>
      )}
      <div style={{ height: 10, borderRadius: 999, background: "var(--surface-inset)", overflow: "hidden" }}>
        <div style={{ width: `${pct}%`, height: "100%", borderRadius: 999, background: fill, transition: "width var(--dur-slow) var(--ease-out)" }} />
      </div>
    </div>
  );
}
