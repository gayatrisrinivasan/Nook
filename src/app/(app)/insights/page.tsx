import { requireUser } from "@/lib/auth";
import { MonthSchema, IdSchema } from "@/lib/schemas";
import { currentMonth, todayISO } from "@/lib/dates";
import { getSummary } from "@/lib/summary";
import { daysLeftIn } from "@/components/stat-cards";
import { InsightsView } from "./insights-view";

// /insights                      → this month, all spending
// /insights?month=2026-08        → a past month
// /insights?tag=ID               → deep-dive on one tag
export default async function InsightsPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; tag?: string }>;
}) {
  const sp = await searchParams;
  const thisMonth = currentMonth();
  const m = MonthSchema.safeParse(sp.month);
  const month = m.success && m.data <= thisMonth ? m.data : thisMonth;
  const t = IdSchema.safeParse(sp.tag);
  const tag = t.success ? t.data : null;

  const { supabase, userId } = await requireUser();
  const summary = await getSummary(supabase, userId, month);

  return (
    <InsightsView
      key={`${month}-${tag ?? "all"}`}
      month={month}
      tag={tag}
      summary={summary}
      daysLeft={daysLeftIn(month, todayISO())}
    />
  );
}
