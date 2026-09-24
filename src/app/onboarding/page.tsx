import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { logout } from "@/actions/auth";
import { ProfileForm } from "@/components/profile-form";

export default async function OnboardingPage() {
  const { supabase, userId } = await requireUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, interests, payday, monthly_saving_goal, onboarded")
    .eq("id", userId)
    .single();

  if (profile?.onboarded) redirect("/dashboard");

  return (
    <main className="mx-auto max-w-md p-6">
      <h1 className="mb-1 text-2xl font-bold">Let&apos;s set up Nook</h1>
      <p className="mb-6 text-gray-600">Takes 30 seconds. You can change this later in Settings.</p>

      <ProfileForm
        mode="onboarding"
        defaults={{
          display_name: profile?.display_name ?? null,
          interests: profile?.interests ?? [],
          payday: profile?.payday ?? null,
          monthly_saving_goal: profile?.monthly_saving_goal ?? 0,
        }}
      />

      <form action={logout} className="mt-6">
        <button className="text-sm underline">Log out</button>
      </form>
    </main>
  );
}
