"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { Icon, type IconName } from "./icon";

export function usePress(disabled?: boolean) {
  const [hover, setHover] = useState(false);
  const [down, setDown] = useState(false);
  const on = !disabled;
  return {
    hover: on && hover,
    down: on && down,
    handlers: {
      onPointerEnter: () => setHover(true),
      onPointerLeave: () => {
        setHover(false);
        setDown(false);
      },
      onPointerDown: () => setDown(true),
      onPointerUp: () => setDown(false),
    },
  };
}

const SIZES = {
  sm: { h: 36, px: 14, fs: 14, icon: 16, gap: 6 },
  md: { h: 44, px: 18, fs: 15, icon: 18, gap: 8 },
  lg: { h: 56, px: 24, fs: 16, icon: 20, gap: 10 },
};

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger";

export function Button({
  children,
  variant = "primary",
  size = "md",
  icon,
  iconRight,
  fullWidth,
  disabled,
  type = "button",
  onClick,
  href,
  download,
  style,
}: {
  children?: ReactNode;
  variant?: Variant;
  size?: keyof typeof SIZES;
  icon?: IconName;
  iconRight?: IconName;
  fullWidth?: boolean;
  disabled?: boolean;
  type?: "button" | "submit";
  onClick?: () => void;
  /** Renders the button as a link. */
  href?: string;
  /** With `href`, uses a plain anchor so the browser downloads instead of routing. */
  download?: boolean;
  style?: CSSProperties;
}) {
  const s = SIZES[size];
  const { hover, down, handlers } = usePress(disabled);
  const v: Record<Variant, { bg: string; fg: string; bd: string }> = {
    primary: { bg: hover ? "var(--surface-inverse-hover)" : "var(--surface-inverse)", fg: "var(--text-inverse)", bd: "transparent" },
    secondary: { bg: hover ? "var(--surface-hover)" : "var(--surface-inset)", fg: "var(--text-primary)", bd: "transparent" },
    outline: { bg: hover ? "var(--surface-inset)" : "var(--surface-card)", fg: "var(--text-primary)", bd: "var(--border-subtle)" },
    ghost: { bg: hover ? "var(--surface-inset)" : "transparent", fg: "var(--text-primary)", bd: "transparent" },
    danger: { bg: hover ? "var(--red-100)" : "var(--negative-bg)", fg: "var(--negative)", bd: "transparent" },
  };
  const c = v[variant];
  const css: CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: s.gap,
    height: s.h,
    padding: `0 ${s.px}px`,
    width: fullWidth ? "100%" : undefined,
    borderRadius: "var(--radius-pill)",
    border: `1px solid ${c.bd}`,
    background: c.bg,
    color: c.fg,
    fontFamily: "var(--font-sans)",
    fontSize: s.fs,
    fontWeight: 600,
    letterSpacing: "-0.005em",
    whiteSpace: "nowrap",
    textDecoration: "none",
    cursor: disabled ? "not-allowed" : "pointer",
    opacity: disabled ? 0.4 : 1,
    transform: down ? "scale(var(--press-scale))" : "none",
    transition: "background var(--dur-fast) var(--ease-out), transform var(--dur-fast) var(--ease-out)",
    ...style,
  };
  const inner = (
    <>
      {icon && <Icon name={icon} size={s.icon} />}
      {children}
      {iconRight && <Icon name={iconRight} size={s.icon} />}
    </>
  );
  if (href && download) {
    return (
      <a href={href} download {...handlers} style={css}>
        {inner}
      </a>
    );
  }
  if (href) {
    return (
      <Link href={href} {...handlers} style={css}>
        {inner}
      </Link>
    );
  }
  return (
    <button type={type} disabled={disabled} onClick={onClick} {...handlers} style={css}>
      {inner}
    </button>
  );
}
