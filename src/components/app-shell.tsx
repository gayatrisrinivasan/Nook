"use client";

import type { ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { BottomNav, type NavItem } from "@/components/ui/bottom-nav";
import { SideNav } from "@/components/ui/side-nav";

const NAV: NavItem[] = [
  { id: "dashboard", label: "Home", icon: "house", href: "/dashboard" },
  { id: "activity", label: "Activity", icon: "list", href: "/activity" },
  { id: "insights", label: "Insights", icon: "sparkles", href: "/insights" },
  { id: "settings", label: "Settings", icon: "settings", href: "/settings" },
];

/**
 * The frame every signed-in page sits in: side rail on desktop, tab bar on mobile.
 * /add takes over the whole screen on mobile, so the tab bar steps out of its way.
 */
export function AppShell({ children, navFooter }: { children: ReactNode; navFooter?: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const active = NAV.find((n) => pathname.startsWith(n.href))?.id ?? "";
  const onAdd = () => router.push("/add");

  return (
    <div className="nook-shell">
      <div className="nook-sidenav">
        <SideNav items={NAV} active={active} onAdd={onAdd} footer={navFooter} />
      </div>
      <main className="nook-main">
        <div className="nook-main-inner">{children}</div>
      </main>
      {!pathname.startsWith("/add") && (
        <div className="nook-bottomnav">
          <BottomNav items={NAV} active={active} onAdd={onAdd} />
        </div>
      )}
    </div>
  );
}
