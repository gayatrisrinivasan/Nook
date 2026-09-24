import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { logout } from "@/actions/auth";
import { SalaryPrompt } from "@/components/salary-prompt";

// Wraps every logged-in page: dashboard, add, tags, insights.
// Sends users who haven't finished onboarding to /onboarding.
export default async function AppLayout({ children }: { children: ReactNode }) {
  const { supabase, userId } = await requireUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarded")
    .eq("id", userId)
    .single();

  if (!profile?.onboarded) redirect("/onboarding");

  return (
    <div>
      <nav className="flex items-center gap-4 border-b p-4">
        <Link href="/dashboard">Dashboard</Link>
        <Link href="/add">Add</Link>
        <Link href="/tags">Tags</Link>
        <Link href="/insights">Insights</Link>
        <Link href="/settings">Settings</Link>
        <form action={logout} className="ml-auto">
          <button className="underline">Log out</button>
        </form>
      </nav>
      <main className="p-4">{children}</main>
      <SalaryPrompt />
    </div>
  );
}
