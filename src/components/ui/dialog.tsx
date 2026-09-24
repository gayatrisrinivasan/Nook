"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Icon, type IconName } from "./icon";

/**
 * Modal. Renders as a bottom sheet under 640px and a centered dialog above.
 */
export function Dialog({
  title,
  description,
  icon,
  children,
  actions,
  onClose,
}: {
  title?: string;
  description?: string;
  icon?: IconName;
  children?: ReactNode;
  actions?: ReactNode;
  onClose?: () => void;
}) {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const f = () => setNarrow(window.innerWidth < 640);
    f();
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, []);
  const asSheet = narrow;
  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 100,
        background: "var(--overlay-scrim)",
        display: "flex",
        alignItems: asSheet ? "flex-end" : "center",
        justifyContent: "center",
        padding: asSheet ? 0 : 24,
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: asSheet ? "none" : 420,
          background: "var(--surface-card)",
          color: "var(--text-primary)",
          borderRadius: asSheet ? "28px 28px 0 0" : "var(--radius-card)",
          padding: asSheet ? "12px 20px 28px" : 24,
          boxShadow: "var(--shadow-float)",
          display: "flex",
          flexDirection: "column",
          gap: 16,
        }}
      >
        {asSheet && <span style={{ alignSelf: "center", width: 40, height: 5, borderRadius: 999, background: "var(--stone-200)" }} />}
        <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
          {icon && (
            <span style={{ width: 48, height: 48, borderRadius: "50%", background: "var(--surface-inset)", display: "grid", placeItems: "center", flex: "none" }}>
              <Icon name={icon} size={22} />
            </span>
          )}
          <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 6, paddingTop: icon ? 2 : 0 }}>
            {title && <div style={{ fontSize: 20, fontWeight: 600, letterSpacing: "-0.01em", lineHeight: 1.25 }}>{title}</div>}
            {description && <div style={{ fontSize: 15, color: "var(--text-secondary)", lineHeight: 1.45 }}>{description}</div>}
          </div>
          {onClose && (
            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              style={{ width: 32, height: 32, borderRadius: "50%", border: 0, background: "var(--surface-inset)", display: "grid", placeItems: "center", cursor: "pointer", flex: "none" }}
            >
              <Icon name="x" size={16} />
            </button>
          )}
        </div>
        {children}
        {actions && <div style={{ display: "flex", gap: 8, flexDirection: asSheet ? "column-reverse" : "row", justifyContent: "flex-end" }}>{actions}</div>}
      </div>
    </div>
  );
}
