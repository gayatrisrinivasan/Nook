import { requireUser } from "@/lib/auth";
import { logout } from "@/actions/auth";
import { ProfileForm } from "@/components/profile-form";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TopBar } from "@/components/ui/top-bar";

export default async function SettingsPage() {
  const { supabase, userId, email } = await requireUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, interests, currency, monthly_saving_goal, salary_frequency, payday, payday_2, salary_weekday, salary_interval_days, salary_anchor")
    .eq("id", userId)
    .single();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 640 }}>
      <TopBar eyebrow={email} title="Settings" />

      <ProfileForm
        mode="settings"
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

      <Card padding="lg" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
        <div>
          <div style={{ fontSize: 16, fontWeight: 600 }}>Tags</div>
          <div style={{ fontSize: 14, color: "var(--text-secondary)" }}>
            Rename, recolour or remove the tags Nook sorts your entries into.
          </div>
        </div>
        <Button variant="outline" href="/tags" icon="tag">
          Manage
        </Button>
      </Card>

      <form action={logout}>
        <Button type="submit" variant="secondary" icon="log-out">
          Log out
        </Button>
      </form>
    </div>
  );
}
