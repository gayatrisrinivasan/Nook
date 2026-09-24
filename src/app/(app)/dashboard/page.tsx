import { requireUser } from "@/lib/auth";

// Placeholder — the real dashboard is Step 6.
export default async function DashboardPage() {
  const { email } = await requireUser();
  return <p>Logged in as {email}. Dashboard coming in Step 6.</p>;
}
