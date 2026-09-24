import { MonthSchema } from "@/lib/schemas";
import { currentMonth } from "@/lib/dates";
import { ActivityView } from "./activity-view";

// /activity                 → this month's ledger
// /activity?month=2026-08   → a past month
export default async function ActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const { month: monthParam } = await searchParams;
  const thisMonth = currentMonth();
  const parsed = MonthSchema.safeParse(monthParam);
  const month = parsed.success && parsed.data <= thisMonth ? parsed.data : thisMonth;

  return <ActivityView key={month} month={month} isCurrentMonth={month === thisMonth} />;
}
