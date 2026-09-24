import type { CSSProperties } from "react";

const SIZES = {
  display: { fs: 56, fw: 700, ls: "-0.035em", cur: 0.6 },
  xl: { fs: 40, fw: 700, ls: "-0.03em", cur: 0.6 },
  lg: { fs: 28, fw: 600, ls: "-0.02em", cur: 0.7 },
  md: { fs: 17, fw: 600, ls: "-0.01em", cur: 1 },
  sm: { fs: 14, fw: 500, ls: "0", cur: 1 },
} as const;

export function formatAmount(n: number, locale = "en-IN", decimals = 2) {
  return Math.abs(n).toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

export type AmountKind = "income" | "expense" | "neutral";

/**
 * Money figure, in rupees (not paise). kind="income" → green with +, "expense" → − in
 * primary ink, "neutral" → no sign. Decimals are dimmed at display sizes.
 */
export function Amount({
  value,
  currency = "₹",
  size = "md",
  kind = "neutral",
  showSign,
  decimals,
  dimDecimals,
  muted,
  locale = "en-IN",
  style,
}: {
  value: number;
  currency?: string;
  size?: keyof typeof SIZES;
  kind?: AmountKind;
  showSign?: boolean;
  decimals?: number;
  dimDecimals?: boolean;
  muted?: boolean;
  locale?: string;
  style?: CSSProperties;
}) {
  const s = SIZES[size];
  const dec = decimals ?? (Number.isInteger(value) && size !== "display" ? 0 : 2);
  const [whole, frac] = formatAmount(value, locale, dec).split(".");
  const sign = (showSign ?? kind !== "neutral") ? (kind === "income" ? "+" : kind === "expense" ? "−" : "") : "";
  const color = muted ? "var(--text-secondary)" : kind === "income" ? "var(--positive)" : "inherit";
  const dim = dimDecimals ?? (size === "display" || size === "xl");
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "baseline",
        whiteSpace: "nowrap",
        fontFamily: "var(--font-sans)",
        fontSize: s.fs,
        fontWeight: s.fw,
        letterSpacing: s.ls,
        lineHeight: 1.05,
        fontVariantNumeric: "tabular-nums",
        color,
        ...style,
      }}
    >
      {sign && <span style={{ marginRight: size === "display" ? 4 : 2 }}>{sign}</span>}
      <span
        style={{
          fontSize: `${s.cur}em`,
          fontWeight: s.cur < 1 ? 500 : s.fw,
          color: s.cur < 1 ? "var(--text-tertiary)" : undefined,
          marginRight: s.cur < 1 ? 4 : 1,
        }}
      >
        {currency}
      </span>
      <span>{whole}</span>
      {frac && <span style={{ color: dim && !muted ? "var(--text-tertiary)" : undefined }}>.{frac}</span>}
    </span>
  );
}
