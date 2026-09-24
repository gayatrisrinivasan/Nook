import type { SupabaseClient } from "@supabase/supabase-js";
import { shiftMonth, todayISO } from "@/lib/dates";
import { lastPaydayOn, type SalarySchedule } from "@/lib/salary-schedule";

export const PROMPT_WINDOW_DAYS = 3; // ask on payday and the 3 days after

export type SalaryPrompt =
  | { show: false }
  | {
      show: true;
      dueOn: string; // the payday we're asking about, "YYYY-MM-DD"
      schedule: SalarySchedule;
      lastAmount: number | null; // minor units
    };

const SCHEDULE_COLUMNS =
  "salary_frequency, payday, payday_2, salary_weekday, salary_interval_days, salary_anchor";

// Show the "Did your salary come in?" popup when ALL are true:
//  - the user set up a salary schedule, and a payday has come due
//  - today is within PROMPT_WINDOW_DAYS of that payday
//  - nothing Salary-tagged has been logged since it
//  - the user hasn't snoozed the prompt
export async function getSalaryPrompt(supabase: SupabaseClient, userId: string): Promise<SalaryPrompt> {
  const { data: profile } = await supabase
    .from("profiles")
    .select(`${SCHEDULE_COLUMNS}, salary_prompt_snoozed_until`)
    .eq("id", userId)
    .single();
  if (!profile) return { show: false };

  const today = todayISO();
  const schedule = profile as SalarySchedule;
  const dueOn = lastPaydayOn(schedule, today);
  if (!dueOn) return { show: false };

  // Measured from the payday itself, so a weekly schedule doesn't keep nagging
  // about a payday that came and went a fortnight ago.
  const elapsed = Math.round(
    (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${dueOn}T00:00:00Z`)) / 86_400_000
  );
  if (elapsed > PROMPT_WINDOW_DAYS) return { show: false };

  const snoozed = (profile as { salary_prompt_snoozed_until: string | null }).salary_prompt_snoozed_until;
  if (snoozed && snoozed > today) return { show: false };

  const { data: salaryTag } = await supabase
    .from("tags")
    .select("id")
    .eq("user_id", userId)
    .eq("is_salary", true)
    .maybeSingle();
  if (!salaryTag) return { show: false };

  const [{ data: sinceDue }, { data: last }] = await Promise.all([
    supabase
      .from("transactions")
      .select("id")
      .eq("user_id", userId)
      .eq("tag_id", salaryTag.id)
      .gte("occurred_on", dueOn)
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
  if (sinceDue?.length) return { show: false };

  return { show: true, dueOn, schedule, lastAmount: last?.amount ?? null };
}

// "later" → ask again tomorrow; "month" → don't ask again until next month
export function snoozeUntil(action: "later" | "month") {
  const today = todayISO();
  if (action === "month") return `${shiftMonth(today.slice(0, 7), 1)}-01`;
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
