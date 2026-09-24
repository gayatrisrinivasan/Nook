import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// For pages / Server Components / Server Actions.
// Redirects to /login if there's no valid session.
export async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) redirect("/login");

  return { supabase, userId: claims.sub, email: claims.email };
}

// For API route handlers. Returns a 401 response instead of redirecting.
// Usage:
//   const auth = await getApiUser();
//   if (!auth.ok) return auth.res;
//   const { supabase, userId } = auth;
export async function getApiUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  if (!claims) {
    return {
      ok: false as const,
      res: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  return { ok: true as const, supabase, userId: claims.sub };
}
