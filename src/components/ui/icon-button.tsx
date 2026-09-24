"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import { Icon, type IconName } from "./icon";
import { usePress } from "./button";

const SIZES = { sm: [36, 18], md: [44, 20], lg: [56, 22], xl: [64, 24] } as const;

type Variant = "surface" | "inset" | "inverse" | "ghost";

export function IconButton({
  icon,
  label,
  showLabel,
  variant = "surface",
  size = "md",
  onClick,
  href,
  download,
  disabled,
  style,
}: {
  icon: IconName;
  label: string;
  showLabel?: boolean;
  variant?: Variant;
  size?: keyof typeof SIZES;
  onClick?: () => void;
  /** Renders the control as a link. */
  href?: string;
  /** With `href`, uses a plain anchor so the browser downloads instead of routing. */
  download?: boolean;
  disabled?: boolean;
  style?: CSSProperties;
}) {
  const [d, is] = SIZES[size];
  const { hover, down, handlers } = usePress(disabled);
  const v: Record<Variant, { bg: string; fg: string }> = {
    surface: { bg: hover ? "var(--surface-inset)" : "var(--surface-card)", fg: "var(--text-primary)" },
    inset: { bg: hover ? "var(--surface-hover)" : "var(--surface-inset)", fg: "var(--text-primary)" },
    inverse: { bg: hover ? "var(--surface-inverse-hover)" : "var(--surface-inverse)", fg: "var(--text-inverse)" },
    ghost: { bg: hover ? "var(--surface-inset)" : "transparent", fg: "var(--text-primary)" },
  };
  const c = v[variant];
  const css: CSSProperties = {
    width: d,
    height: d,
    flex: "none",
    borderRadius: "50%",
    border: 0,
    padding: 0,
    display: "grid",
    placeItems: "center",
    background: c.bg,
    color: c.fg,
    cursor: disabled ? "not-allowed" : "pointer",
    opacity: disabled ? 0.4 : 1,
    transform: down ? "scale(0.94)" : "none",
    transition: "background var(--dur-fast) var(--ease-out), transform var(--dur-fast) var(--ease-out)",
    ...(showLabel ? {} : style),
  };
  const glyph = <Icon name={icon} size={is} />;
  const shared = { "aria-label": label, title: showLabel ? undefined : label, ...handlers, style: css };

  let control;
  if (href && download) {
    control = (
      <a href={href} download {...shared}>
        {glyph}
      </a>
    );
  } else if (href) {
    control = (
      <Link href={href} {...shared}>
        {glyph}
      </Link>
    );
  } else {
    control = (
      <button type="button" onClick={onClick} disabled={disabled} {...shared}>
        {glyph}
      </button>
    );
  }

  if (!showLabel) return control;
  return (
    <div style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", gap: 8, ...style }}>
      {control}
      <span style={{ fontSize: 13, color: "var(--text-secondary)", fontWeight: 500 }}>{label}</span>
    </div>
  );
}
