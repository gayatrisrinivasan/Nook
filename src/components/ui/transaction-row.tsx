"use client";

import { useState, type CSSProperties } from "react";
import { Amount } from "./amount";
import { Chip } from "./chip";
import { tintFromHex } from "@/lib/tag-color";
import type { Kind, Method } from "@/lib/types";

const METHOD_LABEL: Record<Method, string> = { bank: "Bank", cash: "Cash" };

/**
 * One income/expense entry. variant="card" is a standalone white row (stack with 8px gaps);
 * variant="plain" sits inside a Card with dividers.
 */
export function TransactionRow({
  title,
  subtitle,
  amount,
  kind,
  method,
  emoji,
  color,
  meta,
  currency = "₹",
  variant = "card",
  divider,
  onClick,
}: {
  title: string;
  subtitle?: string;
  amount: number; // paise
  kind: Kind;
  method?: Method;
  emoji: string;
  color: string;
  meta?: string;
  currency?: string;
  variant?: "card" | "plain";
  divider?: boolean;
  onClick?: () => void;
}) {
  const [hover, setHover] = useState(false);
  const tint = kind === "income" ? { bg: "var(--positive-bg)", fg: "var(--positive)" } : tintFromHex(color);
  const style: CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: 14,
    minWidth: 0,
    padding: variant === "card" ? "14px 18px 14px 14px" : "14px 4px",
    background: variant === "card" ? (hover && onClick ? "var(--stone-50)" : "var(--surface-card)") : "transparent",
    borderRadius: variant === "card" ? "var(--radius-row)" : 0,
    borderTop: divider ? "1px solid var(--border-subtle)" : "none",
    cursor: onClick ? "pointer" : undefined,
    transition: "background var(--dur-fast)",
  };
  return (
    <div onClick={onClick} onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)} style={style}>
      <span
        style={{
          width: 44,
          height: 44,
          borderRadius: "50%",
          flex: "none",
          display: "grid",
          placeItems: "center",
          background: tint.bg,
          color: tint.fg,
          fontSize: 20,
        }}
      >
        {emoji}
      </span>
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 3 }}>
        <div style={{ fontSize: 16, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {title}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0, fontSize: 14, color: "var(--text-secondary)" }}>
          {method && <Chip variant="outline">{METHOD_LABEL[method]}</Chip>}
          {subtitle && <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{subtitle}</span>}
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 3, flex: "none" }}>
        <Amount value={amount / 100} kind={kind} currency={currency} size="md" />
        {meta && <span style={{ fontSize: 13, color: "var(--text-tertiary)" }}>{meta}</span>}
      </div>
    </div>
  );
}
