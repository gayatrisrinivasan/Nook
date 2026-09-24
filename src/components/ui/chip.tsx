import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { Icon, type IconName } from "./icon";
import { tintFromHex } from "@/lib/tag-color";

const TONES = {
  neutral: ["var(--surface-inset)", "var(--text-secondary)"],
  positive: ["var(--positive-bg)", "var(--positive)"],
  negative: ["var(--negative-bg)", "var(--negative)"],
} as const;

/**
 * filter  — pill used for filtering lists / picking a tag (selected = ink).
 * tag     — small tinted label for categories. Pass `color` (a tag's own hex) for its tint.
 * outline — small bordered label for accounts (Bank, Cash).
 */
export function Chip({
  children,
  variant = "filter",
  tone = "neutral",
  color,
  selected,
  icon,
  emoji,
  onClick,
  href,
  onRemove,
  style,
}: {
  children?: ReactNode;
  variant?: "filter" | "tag" | "outline";
  tone?: keyof typeof TONES;
  color?: string;
  selected?: boolean;
  icon?: IconName;
  emoji?: string;
  onClick?: () => void;
  /** Renders a filter chip as a link, so the choice can live in the URL. */
  href?: string;
  onRemove?: () => void;
  style?: CSSProperties;
}) {
  if (variant === "filter") {
    const css: CSSProperties = {
      height: 40,
      padding: icon || emoji ? "0 16px 0 12px" : "0 16px",
      borderRadius: 999,
      border: 0,
      flex: "none",
      display: "inline-flex",
      alignItems: "center",
      gap: 6,
      cursor: "pointer",
      whiteSpace: "nowrap",
      textDecoration: "none",
      background: selected ? "var(--surface-inverse)" : "var(--surface-card)",
      color: selected ? "var(--text-inverse)" : "var(--text-primary)",
      fontSize: 14,
      fontWeight: 500,
      boxShadow: selected ? "none" : "inset 0 0 0 1px var(--border-subtle)",
      transition: "background var(--dur-fast), color var(--dur-fast)",
      ...style,
    };
    const inner = (
      <>
        {emoji && <span style={{ fontSize: 15, lineHeight: 1 }}>{emoji}</span>}
        {icon && <Icon name={icon} size={16} />}
        {children}
      </>
    );
    if (href) {
      return (
        <Link href={href} aria-current={selected ? "page" : undefined} style={css}>
          {inner}
        </Link>
      );
    }
    return (
      <button type="button" onClick={onClick} aria-pressed={!!selected} style={css}>
        {inner}
      </button>
    );
  }
  const [bg, fg] = variant === "outline" ? ["transparent", "var(--text-secondary)"] : color ? [tintFromHex(color).bg, tintFromHex(color).fg] : TONES[tone];
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        height: 24,
        padding: "0 9px",
        borderRadius: 999,
        background: bg,
        color: fg,
        fontSize: 12,
        fontWeight: 600,
        letterSpacing: "0.01em",
        whiteSpace: "nowrap",
        flex: "none",
        boxShadow: variant === "outline" ? "inset 0 0 0 1px var(--border-subtle)" : "none",
        ...style,
      }}
    >
      {emoji && <span style={{ fontSize: 12, lineHeight: 1 }}>{emoji}</span>}
      {icon && <Icon name={icon} size={13} />}
      {children}
      {onRemove && (
        <button
          type="button"
          aria-label="Remove"
          onClick={onRemove}
          style={{
            border: 0,
            background: "transparent",
            padding: 0,
            marginRight: -3,
            display: "grid",
            placeItems: "center",
            color: "inherit",
            cursor: "pointer",
          }}
        >
          <Icon name="x" size={13} />
        </button>
      )}
    </span>
  );
}
