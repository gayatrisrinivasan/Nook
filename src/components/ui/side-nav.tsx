import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { Icon } from "./icon";
import { Button } from "./button";
import type { NavItem } from "./bottom-nav";

/** Desktop navigation rail (≥ 900px). */
export function SideNav({
  items,
  active,
  onAdd,
  footer,
  brand = "Nook",
  style,
}: {
  items: NavItem[];
  active: string;
  onAdd: () => void;
  footer?: ReactNode;
  brand?: string;
  style?: CSSProperties;
}) {
  return (
    <nav style={{ width: "var(--sidenav-width)", flex: "none", display: "flex", flexDirection: "column", gap: 24, padding: "28px 16px", ...style }}>
      <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-0.03em", padding: "0 12px" }}>{brand}</div>
      <Button icon="plus" onClick={onAdd} fullWidth>
        Add entry
      </Button>
      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {items.map((it) => {
          const on = it.id === active;
          return (
            <Link
              key={it.id}
              href={it.href}
              aria-current={on ? "page" : undefined}
              style={{
                height: 44,
                padding: "0 12px",
                border: 0,
                borderRadius: "var(--radius-sm)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 12,
                textAlign: "left",
                background: on ? "var(--surface-card)" : "transparent",
                color: on ? "var(--text-primary)" : "var(--text-secondary)",
                fontSize: 15,
                fontWeight: on ? 600 : 500,
                textDecoration: "none",
              }}
            >
              <Icon name={it.icon} size={20} />
              {it.label}
            </Link>
          );
        })}
      </div>
      {footer && <div style={{ marginTop: "auto" }}>{footer}</div>}
    </nav>
  );
}
