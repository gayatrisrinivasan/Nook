import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { Icon } from "./icon";

/** AI-generated observation. Inverse (ink) by default so insights read as a distinct voice. */
export function InsightCard({
  eyebrow = "Insight",
  title,
  children,
  action,
  onAction,
  href,
  tone = "inverse",
  onDismiss,
  style,
}: {
  eyebrow?: string;
  title?: ReactNode;
  children?: ReactNode;
  action?: string;
  onAction?: () => void;
  /** Renders the action as a link instead of a button. */
  href?: string;
  tone?: "inverse" | "surface";
  onDismiss?: () => void;
  style?: CSSProperties;
}) {
  const inv = tone === "inverse";
  return (
    <div
      style={{
        background: inv ? "var(--surface-inverse)" : "var(--surface-card)",
        color: inv ? "var(--text-inverse)" : "var(--text-primary)",
        borderRadius: "var(--radius-card)",
        padding: 22,
        display: "flex",
        flexDirection: "column",
        gap: 12,
        minWidth: 0,
        ...style,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            fontSize: 12,
            fontWeight: 600,
            letterSpacing: "0.04em",
            textTransform: "uppercase",
            color: inv ? "var(--text-inverse-secondary)" : "var(--text-secondary)",
          }}
        >
          <Icon name="sparkles" size={14} />
          {eyebrow}
        </span>
        {onDismiss && (
          <button
            type="button"
            aria-label="Dismiss"
            onClick={onDismiss}
            style={{ border: 0, background: "transparent", padding: 4, margin: -4, color: "inherit", opacity: 0.6, cursor: "pointer", display: "grid" }}
          >
            <Icon name="x" size={16} />
          </button>
        )}
      </div>
      {title && <div style={{ fontSize: 20, fontWeight: 600, lineHeight: 1.3, letterSpacing: "-0.01em" }}>{title}</div>}
      {children && (
        <div style={{ fontSize: 15, lineHeight: 1.5, color: inv ? "var(--text-inverse-secondary)" : "var(--text-secondary)" }}>
          {children}
        </div>
      )}
      {action &&
        (() => {
          const css = {
            alignSelf: "flex-start" as const,
            marginTop: 4,
            height: 36,
            padding: "0 14px",
            borderRadius: 999,
            border: 0,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            fontSize: 14,
            fontWeight: 600,
            textDecoration: "none",
            background: inv ? "rgba(255,255,255,0.12)" : "var(--surface-inset)",
            color: "inherit",
          };
          const inner = (
            <>
              {action}
              <Icon name="arrow-right" size={16} />
            </>
          );
          return href ? (
            <Link href={href} style={css}>
              {inner}
            </Link>
          ) : (
            <button type="button" onClick={onAction} style={css}>
              {inner}
            </button>
          );
        })()}
    </div>
  );
}
