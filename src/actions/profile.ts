"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { rupeesField } from "@/lib/money";
import { INTEREST_KEYS } from "@/lib/constants";

const ProfileSchema = z.object({
  display_name: z.string().trim().max(60).transform((s) => s || null),
  interests: z.array(z.enum(INTEREST_KEYS)).max(INTEREST_KEYS.length),
  payday: z.preprocess(
    (v) => (v === "" || v == null ? null : Number(v)),
    z.number().int().min(1, "Payday must be 1–31").max(31, "Payday must be 1–31").nullable()
  ),
  monthly_saving_goal: rupeesField({ allowZero: true }),
});

export type ProfileState = { error?: string; saved?: boolean } | undefined;

export async function saveProfile(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const parsed = ProfileSchema.safeParse({
    display_name: String(formData.get("display_name") ?? ""),
    interests: formData.getAll("interests"),
    payday: formData.get("payday"),
    monthly_saving_goal: String(formData.get("monthly_saving_goal") ?? "") || "0",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { supabase, userId } = await requireUser();
  const { error } = await supabase
    .from("profiles")
    .update({ ...parsed.data, onboarded: true })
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
