"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { moneyField } from "@/lib/money";
import { CURRENCY_CODES } from "@/lib/currency";
import { INTEREST_KEYS, SALARY_FREQUENCY_KEYS } from "@/lib/constants";
import { todayISO } from "@/lib/dates";

const optionalInt = (min: number, max: number, message: string) =>
  z.preprocess(
    (v) => (v === "" || v == null ? null : Number(v)),
    z.number().int().min(min, message).max(max, message).nullable()
  );

const ProfileSchema = z
  .object({
    display_name: z.string().trim().max(60).transform((s) => s || null),
    interests: z.array(z.enum(INTEREST_KEYS)).max(INTEREST_KEYS.length),
    currency: z.enum(CURRENCY_CODES),
    monthly_saving_goal: moneyField({ allowZero: true }),
    salary_frequency: z.enum(SALARY_FREQUENCY_KEYS),
    payday: optionalInt(1, 31, "Payday must be 1–31"),
    payday_2: optionalInt(1, 31, "The second payday must be 1–31"),
    salary_weekday: optionalInt(0, 6, "Pick a day of the week"),
    salary_interval_days: optionalInt(1, 90, "Pay every 1–90 days"),
    salary_anchor: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date you were last paid")
      .nullable()
      .catch(null),
  })
  // Each cadence needs its own fields — the same rule the database enforces, checked
  // here first so the user gets a sentence instead of a constraint violation.
  .superRefine((v, ctx) => {
    const need = (ok: boolean, message: string) => {
      if (!ok) ctx.addIssue({ code: "custom", message });
    };
    switch (v.salary_frequency) {
      case "semimonthly":
        need(v.payday !== null && v.payday_2 !== null, "Enter both paydays");
        break;
      case "weekly":
        need(v.salary_weekday !== null, "Pick the day you're paid");
        break;
      case "fortnightly":
        need(!!v.salary_anchor, "Pick a date you were last paid");
        break;
      case "custom":
        need(v.salary_interval_days !== null, "Enter how many days between paydays");
        need(!!v.salary_anchor, "Pick a date you were last paid");
        break;
    }
  });

export type ProfileState = { error?: string; saved?: boolean } | undefined;

export async function saveProfile(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const str = (k: string) => String(formData.get(k) ?? "");
  const parsed = ProfileSchema.safeParse({
    display_name: str("display_name"),
    interests: formData.getAll("interests"),
    currency: str("currency"),
    monthly_saving_goal: str("monthly_saving_goal") || "0",
    salary_frequency: str("salary_frequency") || "monthly",
    payday: formData.get("payday"),
    payday_2: formData.get("payday_2"),
    salary_weekday: formData.get("salary_weekday"),
    salary_interval_days: formData.get("salary_interval_days"),
    salary_anchor: str("salary_anchor") || null,
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  // Only the fields the chosen cadence uses get stored; the rest are cleared so a
  // stale weekday from a previous setting can't leak into the reminder.
  const v = parsed.data;
  const f = v.salary_frequency;
  const schedule = {
    salary_frequency: f,
    payday: f === "monthly" || f === "semimonthly" ? v.payday : null,
    payday_2: f === "semimonthly" ? v.payday_2 : null,
    salary_weekday: f === "weekly" ? v.salary_weekday : null,
    salary_interval_days: f === "custom" ? v.salary_interval_days : null,
    salary_anchor: f === "fortnightly" || f === "custom" ? (v.salary_anchor ?? todayISO()) : null,
  };

  const { supabase, userId } = await requireUser();
  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: v.display_name,
      interests: v.interests,
      currency: v.currency,
      monthly_saving_goal: v.monthly_saving_goal,
      ...schedule,
      onboarded: true,
    })
    .eq("id", userId);

  if (error) {
    console.error("saveProfile failed:", error);
    return {
      error: process.env.NODE_ENV === "development" ? error.message : "Couldn't save. Try again.",
    };
  }

  revalidatePath("/", "layout");
  if (formData.get("mode") === "onboarding") redirect("/dashboard");
  return { saved: true };
}
