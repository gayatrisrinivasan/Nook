import type { SupabaseClient } from "@supabase/supabase-js";
import { monthRange, shiftMonth, todayISO } from "@/lib/dates";

export const PROMPT_WINDOW_DAYS = 3; // ask on payday and the 3 days after

export type SalaryPrompt =
  | { show: false }
  | { show: true; payday: number; lastAmount: number | null }; // lastAmount in paise

// Show the "Did you get your salary yet?" popup when ALL are true:
//  - user set a payday, and today is payday … payday+3 (payday 31 → last day of short months)
//  - no Salary-tagged income logged this month yet
//  - user hasn't snoozed it
export async function getSalaryPrompt(supabase: SupabaseClient, userId: string): Promise<SalaryPrompt> {
  const { data: profile } = await supabase
    .from("profiles")
    .select("payday, salary_prompt_snoozed_until")
    .eq("id", userId)
    .single();
  if (!profile?.payday) return { show: false };

  const today = todayISO();
  const month = today.slice(0, 7);
  const [y, m] = month.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const payday = Math.min(profile.payday, daysInMonth);
  const day = Number(today.slice(8));

  if (day < payday || day > payday + PROMPT_WINDOW_DAYS) return { show: false };
  if (profile.salary_prompt_snoozed_until && profile.salary_prompt_snoozed_until > today) return { show: false };

  const { data: salaryTag } = await supabase
    .from("tags")
    .select("id")
    .eq("user_id", userId)
    .eq("is_salary", true)
    .maybeSingle();
  if (!salaryTag) return { show: false };

  const { start, end } = monthRange(month);
  const [{ data: thisMonth }, { data: last }] = await Promise.all([
    supabase
      .from("transactions")
      .select("id")
      .eq("user_id", userId)
      .eq("tag_id", salaryTag.id)
      .gte("occurred_on", start)
      .lt("occurred_on", end)
      .limit(1),
    supabase
      .from("transactions")
      .select("amount")
      .eq("user_id", userId)
      .eq("tag_id", salaryTag.id)
      .order("occurred_on", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  if (thisMonth?.length) return { show: false };

  return { show: true, payday, lastAmount: last?.amount ?? null };
}

// "later" → ask again tomorrow; "month" → don't ask again until next month
export function snoozeUntil(action: "later" | "month") {
  const today = todayISO();
  if (action === "month") return `${shiftMonth(today.slice(0, 7), 1)}-01`;
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
