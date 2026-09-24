import type { CSSProperties } from "react";
import Link from "next/link";
import { Icon, type IconName } from "./icon";

export type NavItem = { id: string; label: string; icon: IconName; href: string };

/** Mobile tab bar (< 900px), with a centre add button for quick entry. */
export function BottomNav({
  items,
  active,
  onAdd,
  style,
}: {
  items: NavItem[];
  active: string;
  onAdd: () => void;
  style?: CSSProperties;
}) {
  const half = Math.ceil(items.length / 2);
  const tab = (it: NavItem) => {
    const on = it.id === active;
    return (
      <Link
        key={it.id}
        href={it.href}
        aria-current={on ? "page" : undefined}
        style={{
          flex: 1,
          minWidth: 0,
          height: 56,
          border: 0,
          background: "transparent",
          cursor: "pointer",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 4,
          color: on ? "var(--text-primary)" : "var(--text-tertiary)",
          fontSize: 12,
          fontWeight: on ? 600 : 500,
          textDecoration: "none",
        }}
      >
        <Icon name={it.icon} size={22} />
        {it.label}
      </Link>
    );
  };
  return (
    <nav
      style={{
        display: "flex",
        alignItems: "center",
        padding: "8px 12px calc(8px + env(safe-area-inset-bottom))",
        background: "var(--surface-card)",
        boxShadow: "var(--shadow-nav)",
        ...style,
      }}
    >
      {items.slice(0, half).map(tab)}
      <div style={{ flex: 1, display: "grid", placeItems: "center" }}>
        <button
          type="button"
          aria-label="Add entry"
          onClick={onAdd}
          style={{
            width: 52,
            height: 52,
            borderRadius: "50%",
            border: 0,
            background: "var(--surface-inverse)",
            color: "var(--text-inverse)",
            display: "grid",
            placeItems: "center",
            cursor: "pointer",
          }}
        >
          <Icon name="plus" size={24} />
        </button>
      </div>
      {items.slice(half).map(tab)}
    </nav>
  );
}
