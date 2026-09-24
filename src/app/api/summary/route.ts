import { NextResponse } from "next/server";
import { getApiUser } from "@/lib/auth";
import { dbError, jsonError } from "@/lib/api";
import { MonthSchema } from "@/lib/schemas";
import { currentMonth } from "@/lib/dates";
import { getSummary } from "@/lib/summary";

// GET /api/summary?month=YYYY-MM (defaults to current month, IST) → Summary
export async function GET(req: Request) {
  const auth = await getApiUser();
  if (!auth.ok) return auth.res;

  const month = MonthSchema.safeParse(new URL(req.url).searchParams.get("month") || currentMonth());
  if (!month.success) return jsonError(month.error.issues[0].message);

  try {
    return NextResponse.json(await getSummary(auth.supabase, auth.userId, month.data));
  } catch (e) {
    return dbError(e as { code?: string; message: string });
  }
}
