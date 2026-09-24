import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { logout } from "@/actions/auth";
import { AppShell } from "@/components/app-shell";
import { CurrencyProvider } from "@/lib/currency-context";
import { currencyOf } from "@/lib/currency";
import { SalaryPrompt } from "@/components/salary-prompt";
import { Icon } from "@/components/ui/icon";

// Wraps every logged-in page: dashboard, activity, add, tags, insights, settings.
// Sends users who haven't finished onboarding to /onboarding.
export default async function AppLayout({ children }: { children: ReactNode }) {
  const { supabase, userId } = await requireUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarded, currency")
    .eq("id", userId)
    .single();

  if (!profile?.onboarded) redirect("/onboarding");

  return (
    <CurrencyProvider code={currencyOf(profile.currency).code}>
      <AppShell
        navFooter={
          <form action={logout}>
            <button
              type="submit"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                width: "100%",
                height: 44,
                padding: "0 12px",
                border: 0,
                borderRadius: "var(--radius-sm)",
                background: "transparent",
                color: "var(--text-secondary)",
                fontFamily: "inherit",
                fontSize: 15,
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              <Icon name="log-out" size={20} />
              Log out
            </button>
          </form>
        }
      >
        {children}
      </AppShell>
      <SalaryPrompt />
    </CurrencyProvider>
  );
}
