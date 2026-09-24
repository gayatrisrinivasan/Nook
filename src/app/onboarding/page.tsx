import { requireUser } from "@/lib/auth";
import { logout } from "@/actions/auth";

// Placeholder — the real onboarding form is Step 3.
// Lives outside (app)/ so the onboarding redirect in that layout doesn't loop.
export default async function OnboardingPage() {
  const { email } = await requireUser();
  return (
    <main className="p-6">
      <h1 className="text-xl font-bold">Welcome, {email}</h1>
      <p>Onboarding form comes in Step 3.</p>
      <form action={logout}>
        <button className="underline">Log out</button>
      </form>
    </main>
  );
}
