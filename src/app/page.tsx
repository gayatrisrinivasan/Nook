import { redirect } from "next/navigation";

// Root → dashboard. proxy.ts sends logged-out users to /login first.
export default function Home() {
  redirect("/dashboard");
}
