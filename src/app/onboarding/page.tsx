import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { logout } from "@/actions/auth";
import { ProfileForm } from "@/components/profile-form";
import { Button } from "@/components/ui/button";

export default async function OnboardingPage() {
  const { supabase, userId } = await requireUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, interests, currency, monthly_saving_goal, salary_frequency, payday, payday_2, salary_weekday, salary_interval_days, salary_anchor, onboarded")
    .eq("id", userId)
    .single();

  if (profile?.onboarded) redirect("/dashboard");

  return (
    <main
      style={{
        width: "100%",
        maxWidth: 680,
        margin: "0 auto",
        padding: "40px var(--gutter-mobile) 64px",
        display: "flex",
        flexDirection: "column",
        gap: 24,
      }}
    >
      <div>
        <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700, letterSpacing: "-0.03em" }}>Let&apos;s set up Nook</h1>
        <p style={{ margin: "6px 0 0", fontSize: 16, color: "var(--text-secondary)" }}>
          Takes 30 seconds. You can change any of this later in Settings.
        </p>
      </div>

      <ProfileForm
        mode="onboarding"
        defaults={{
          display_name: profile?.display_name ?? null,
          interests: profile?.interests ?? [],
          currency: profile?.currency ?? null,
          monthly_saving_goal: profile?.monthly_saving_goal ?? 0,
          salary_frequency: profile?.salary_frequency ?? null,
          payday: profile?.payday ?? null,
          payday_2: profile?.payday_2 ?? null,
          salary_weekday: profile?.salary_weekday ?? null,
          salary_interval_days: profile?.salary_interval_days ?? null,
          salary_anchor: profile?.salary_anchor ?? null,
        }}
      />

      <form action={logout}>
        <Button type="submit" variant="ghost" size="sm" icon="log-out">
          Log out
        </Button>
      </form>
    </main>
  );
}
