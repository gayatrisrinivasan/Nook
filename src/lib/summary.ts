import type { SupabaseClient } from "@supabase/supabase-js";
import { monthRange, shiftMonth, todayISO } from "@/lib/dates";
import type { Kind, Summary, TagTotal } from "@/lib/types";

type RawTagRow = {
  kind: Kind; tag_id: string | null; name: string | null; color: string | null; emoji: string | null;
  total: number; cnt: number;
};
type RawDay = { day: string; income: number; expense: number; savings: number };
type RawMonth = { month: string; income: number; expense: number; savings: number };

const n = (v: unknown) => Number(v ?? 0);
const pctChange = (cur: number, prev: number) =>
  prev === 0 ? null : Math.round(((cur - prev) / prev) * 1000) / 10;

// Used by /api/summary, the dashboard (server-side), insights (Step 7) and PDF export (Step 9)
export async function getSummary(
  supabase: SupabaseClient,
  userId: string,
  month: string
): Promise<Summary> {
  const [{ data, error }, { data: profile }] = await Promise.all([
    supabase.rpc("month_summary", { p_month: month }),
    supabase.from("profiles").select("monthly_saving_goal").eq("id", userId).single(),
  ]);
  if (error) throw error;

  const income = n(data.income);
  const expense = n(data.expense);
  const savings = n(data.savings);
  // What's actually left: earnings minus spending minus what was set aside.
  const net = income - expense - savings;
  const prevIncome = n(data.prev?.income);
  const prevExpense = n(data.prev?.expense);
  const prevSavings = n(data.prev?.savings);

  // Tag breakdown split by kind, with % share
  const tagRows = (data.by_tag ?? []) as RawTagRow[];
  const totalsFor = (kind: Kind, kindTotal: number): TagTotal[] =>
    tagRows
      .filter((r) => r.kind === kind)
      .map((r) => ({
        tag_id: r.tag_id,
        name: r.name ?? "Untagged",
        color: r.color ?? "#9ca3af",
        emoji: r.emoji ?? "🏷️",
        total: n(r.total),
        count: n(r.cnt),
        share: kindTotal ? Math.round((n(r.total) / kindTotal) * 1000) / 10 : 0,
      }));

  // Fill every day of the month (up to today for the current month)
  const { start, end } = monthRange(month);
  const today = todayISO();
  const isCurrent = today.startsWith(month);
  const dayMap = new Map((data.daily as RawDay[]).map((d) => [d.day, d]));
  const daily: Summary["daily"] = [];
  for (const d = new Date(`${start}T00:00:00Z`); ; d.setUTCDate(d.getUTCDate() + 1)) {
    const iso = d.toISOString().slice(0, 10);
    if (iso >= end || (isCurrent && iso > today)) break;
    const row = dayMap.get(iso);
    daily.push({ day: iso, income: n(row?.income), expense: n(row?.expense), savings: n(row?.savings) });
  }

  // Fill all 6 trend months, including empty ones
  const trendMap = new Map((data.trend as RawMonth[]).map((m) => [m.month, m]));
  const trend = [5, 4, 3, 2, 1, 0].map((i) => {
    const m = shiftMonth(month, -i);
    const row = trendMap.get(m);
    return { month: m, income: n(row?.income), expense: n(row?.expense), savings: n(row?.savings) };
  });

  const byMethod = {
    bank: { income: n(data.by_method?.bank?.income), expense: n(data.by_method?.bank?.expense) },
    cash: { income: n(data.by_method?.cash?.income), expense: n(data.by_method?.cash?.expense) },
  };

  const bank = n(data.balances?.bank);
  const cash = n(data.balances?.cash);

  // The goal tracks money deliberately set aside under the Savings tag, not
  // whatever happened to be left over at the end of the month.
  const target = n(profile?.monthly_saving_goal);
  const saved = savings;

  return {
    month,
    income,
    expense,
    savings,
    net,
    count: n(data.count),
    prev: {
      month: shiftMonth(month, -1),
      income: prevIncome,
      expense: prevExpense,
      savings: prevSavings,
      net: prevIncome - prevExpense - prevSavings,
    },
    change: {
      income: pctChange(income, prevIncome),
      expense: pctChange(expense, prevExpense),
      savings: pctChange(savings, prevSavings),
    },
    byTag: { income: totalsFor("income", income), expense: totalsFor("expense", expense) },
    byMethod,
    daily,
    trend,
    balances: { bank, cash, total: bank + cash },
    goal: { target, saved, pct: target ? Math.min(100, Math.round((saved / target) * 100)) : null },
  };
}
