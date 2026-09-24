import { NextResponse } from "next/server";
import { getApiUser } from "@/lib/auth";
import { jsonError } from "@/lib/api";
import { MonthSchema } from "@/lib/schemas";
import { currentMonth, monthRange, todayISO } from "@/lib/dates";
import { getSummary } from "@/lib/summary";
import { TX_COLUMNS } from "@/lib/tx";
import { renderStatement } from "@/lib/pdf/statement";
import { currencyOf } from "@/lib/currency";
import type { Transaction } from "@/lib/types";

export const maxDuration = 30;

// GET /api/export?month=YYYY-MM → PDF download (bill-style monthly statement)
export async function GET(req: Request) {
  const auth = await getApiUser();
  if (!auth.ok) return auth.res;
  const { supabase, userId } = auth;

  const month = MonthSchema.safeParse(new URL(req.url).searchParams.get("month") || currentMonth());
  if (!month.success) return jsonError(month.error.issues[0].message);
  const { start, end } = monthRange(month.data);

  try {
    const [summary, txRes, profileRes, claimsRes] = await Promise.all([
      getSummary(supabase, userId, month.data),
      supabase
        .from("transactions")
        .select(TX_COLUMNS)
        .eq("user_id", userId)
        .gte("occurred_on", start)
        .lt("occurred_on", end)
        .order("occurred_on", { ascending: true })
        .order("created_at", { ascending: true })
        .limit(2000),
      supabase.from("profiles").select("display_name, currency").eq("id", userId).single(),
      supabase.auth.getClaims(),
    ]);
    if (txRes.error) throw txRes.error;

    const statementNo = `STM-${month.data.replace("-", "")}-${userId.slice(0, 6).toUpperCase()}`;
    const pdf = await renderStatement({
      month: month.data,
      statementNo,
      issuedOn: todayISO(),
      name: profileRes.data?.display_name ?? null,
      email: claimsRes.data?.claims.email ?? null,
      summary,
      transactions: txRes.data as unknown as Transaction[],
      currency: currencyOf(profileRes.data?.currency).code,
    });

    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="nook-statement-${month.data}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (e) {
    console.error("[export]", e);
    return jsonError("Couldn't generate the PDF", 500);
  }
}
