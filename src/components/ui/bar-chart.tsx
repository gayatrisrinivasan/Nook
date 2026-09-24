import type { CSSProperties } from "react";

export type BarDatum = { label: string; value: number };

/** Minimal bar chart. The highlighted bar is ink; the rest are stone. */
export function BarChart({
  data,
  highlight,
  height = 160,
  formatValue,
  onSelect,
  style,
}: {
  data: BarDatum[];
  highlight?: number;
  height?: number;
  formatValue?: (v: number) => string;
  onSelect?: (i: number) => void;
  style?: CSSProperties;
}) {
  const max = Math.max(...data.map((d) => d.value)) || 1;
  const hi = highlight ?? data.length - 1;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, ...style }}>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height }}>
        {data.map((d, i) => (
          <div
            key={i}
            onClick={() => onSelect?.(i)}
            title={formatValue ? formatValue(d.value) : String(d.value)}
            style={{
              flex: 1,
              minWidth: 0,
              height: `${Math.max(4, (d.value / max) * 100)}%`,
              borderRadius: 8,
              background: i === hi ? "var(--surface-inverse)" : "var(--stone-200)",
              cursor: onSelect ? "pointer" : undefined,
              transition: "height var(--dur-slow) var(--ease-out), background var(--dur-base)",
            }}
          />
        ))}
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        {data.map((d, i) => (
          <span
            key={i}
            style={{ flex: 1, minWidth: 0, textAlign: "center", fontSize: 12, color: i === hi ? "var(--text-primary)" : "var(--text-tertiary)", fontWeight: i === hi ? 600 : 400 }}
          >
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
}
