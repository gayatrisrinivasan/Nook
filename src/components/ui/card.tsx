import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";

const TONES = {
  surface: ["var(--surface-card)", "var(--text-primary)"],
  inset: ["var(--surface-inset)", "var(--text-primary)"],
  inverse: ["var(--surface-inverse)", "var(--text-inverse)"],
  sand: ["var(--tint-sand)", "var(--text-primary)"],
  sage: ["var(--tint-sage)", "var(--text-primary)"],
  lilac: ["var(--tint-lilac)", "var(--text-primary)"],
  sky: ["var(--tint-sky)", "var(--text-primary)"],
} as const;
const PAD = { none: 0, sm: 12, md: 20, lg: 28 } as const;

export function Card({
  children,
  tone = "surface",
  padding = "md",
  radius = "card",
  onClick,
  href,
  style,
}: {
  children?: ReactNode;
  tone?: keyof typeof TONES;
  padding?: keyof typeof PAD;
  radius?: "card" | "row";
  onClick?: () => void;
  /** Turns the whole card into a link. */
  href?: string;
  style?: CSSProperties;
}) {
  const [bg, fg] = TONES[tone];
  const css: CSSProperties = {
    background: bg,
    color: fg,
    padding: PAD[padding],
    borderRadius: radius === "row" ? "var(--radius-row)" : "var(--radius-card)",
    cursor: onClick || href ? "pointer" : undefined,
    textDecoration: "none",
    minWidth: 0,
    ...style,
  };
  if (href) {
    return (
      <Link href={href} style={css}>
        {children}
      </Link>
    );
  }
  return (
    <div onClick={onClick} style={css}>
      {children}
    </div>
  );
}
