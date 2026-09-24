import { requireUser } from "@/lib/auth";
import { ProfileForm } from "@/components/profile-form";

export default async function SettingsPage() {
  const { supabase, userId, email } = await requireUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, interests, payday, monthly_saving_goal")
    .eq("id", userId)
    .single();

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold">Settings</h1>
      <p className="mb-6 text-gray-600">{email}</p>

      <ProfileForm
        mode="settings"
        defaults={{
          display_name: profile?.display_name ?? null,
          interests: profile?.interests ?? [],
          payday: profile?.payday ?? null,
          monthly_saving_goal: profile?.monthly_saving_goal ?? 0,
        }}
      />
    </div>
  );
}
