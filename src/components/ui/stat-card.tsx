import type { CSSProperties } from "react";
import { Icon, type IconName } from "./icon";
import { Amount } from "./amount";

const TONES = {
  surface: ["var(--surface-card)", "var(--text-primary)", "var(--text-secondary)", "var(--surface-inset)"],
  inverse: ["var(--surface-inverse)", "var(--text-inverse)", "var(--text-inverse-secondary)", "rgba(255,255,255,0.12)"],
  sand: ["var(--tint-sand)", "var(--text-primary)", "var(--tint-sand-ink)", "rgba(255,255,255,0.6)"],
  sage: ["var(--tint-sage)", "var(--text-primary)", "var(--tint-sage-ink)", "rgba(255,255,255,0.6)"],
  lilac: ["var(--tint-lilac)", "var(--text-primary)", "var(--tint-lilac-ink)", "rgba(255,255,255,0.6)"],
  sky: ["var(--tint-sky)", "var(--text-primary)", "var(--tint-sky-ink)", "rgba(255,255,255,0.6)"],
} as const;

function Sparkline({ data, color }: { data: number[]; color: string }) {
  const w = 120;
  const h = 32;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const pts = data
    .map((v, i) => `${(i / (data.length - 1)) * w},${h - ((v - min) / (max - min || 1)) * (h - 4) - 2}`)
    .join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={{ width: "100%", height: h, display: "block" }}>
      <polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth="1.75"
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function StatCard({
  label,
  value,
  currency = "₹",
  delta,
  deltaDirection = "up",
  icon = "arrow-up-right",
  tone = "surface",
  trend,
  onClick,
  style,
}: {
  label: string;
  value: number; // rupees
  currency?: string;
  delta?: string;
  deltaDirection?: "up" | "down";
  icon?: IconName | null;
  tone?: keyof typeof TONES;
  trend?: number[];
  onClick?: () => void;
  style?: CSSProperties;
}) {
  const [bg, fg, sub, chip] = TONES[tone];
  const good = deltaDirection === "up";
  return (
    <div
      onClick={onClick}
      style={{
        background: bg,
        color: fg,
        borderRadius: "var(--radius-lg)",
        padding: 18,
        display: "flex",
        flexDirection: "column",
        gap: 14,
        minWidth: 0,
        cursor: onClick ? "pointer" : undefined,
        ...style,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, minHeight: 30 }}>
        <span style={{ fontSize: 14, fontWeight: 500, color: sub }}>{label}</span>
        {icon && (
          <span style={{ width: 30, height: 30, borderRadius: "50%", background: chip, display: "grid", placeItems: "center" }}>
            <Icon name={icon} size={16} />
          </span>
        )}
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
        <Amount value={value} currency={currency} size="lg" dimDecimals={false} style={{ color: fg }} />
        {delta && (
          <span
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: tone === "inverse" ? (good ? "#7FD3A2" : "#F2A193") : good ? "var(--positive)" : "var(--negative)",
            }}
          >
            {delta}
          </span>
        )}
      </div>
      {trend && <Sparkline data={trend} color={fg} />}
    </div>
  );
}
