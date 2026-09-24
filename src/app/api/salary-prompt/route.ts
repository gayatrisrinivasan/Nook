import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiUser } from "@/lib/auth";
import { dbError, readJson } from "@/lib/api";
import { getSalaryPrompt, snoozeUntil } from "@/lib/salary";

// GET /api/salary-prompt → { show: false } | { show: true, payday, lastAmount }
export async function GET() {
  const auth = await getApiUser();
  if (!auth.ok) return auth.res;
  return NextResponse.json(await getSalaryPrompt(auth.supabase, auth.userId));
}

const SnoozeSchema = z.object({ action: z.enum(["later", "month"]) });

// POST /api/salary-prompt { action: "later" | "month" } → { snoozedUntil }
export async function POST(req: Request) {
  const auth = await getApiUser();
  if (!auth.ok) return auth.res;

  const body = await readJson(req, SnoozeSchema);
  if (!body.ok) return body.res;

  const snoozedUntil = snoozeUntil(body.data.action);
  const { error } = await auth.supabase
    .from("profiles")
    .update({ salary_prompt_snoozed_until: snoozedUntil })
    .eq("id", auth.userId);
  if (error) return dbError(error);

  return NextResponse.json({ snoozedUntil });
}
