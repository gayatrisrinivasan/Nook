import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { MonthSchema } from "@/lib/schemas";
import { currentMonth, formatMonth, shiftMonth, todayISO } from "@/lib/dates";
import { formatINR } from "@/lib/money";
import { getSummary } from "@/lib/summary";
import { GoalCard, StatCard, daysLeftIn, signed } from "@/components/stat-cards";
import { InsightCard } from "./insight-card";
import { TransactionList } from "./transaction-list";

// Kept deliberately light: actions, 3 numbers, goal, one AI insight, your entries.
// Charts, balances and comparisons live on /insights.
export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const { month: monthParam } = await searchParams;
  const thisMonth = currentMonth();
  const parsed = MonthSchema.safeParse(monthParam);
  const month = parsed.success && parsed.data <= thisMonth ? parsed.data : thisMonth;

  const { supabase, userId } = await requireUser();
  const s = await getSummary(supabase, userId, month);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">{formatMonth(month)}</h1>
        <nav className="flex gap-3">
          {/* plain <a>, not <Link>: it's a file download, not a page */}
          <a href={`/api/export?month=${month}`} className="underline">⬇ PDF</a>
          <Link href={`/dashboard?month=${shiftMonth(month, -1)}`} className="underline">← Prev</Link>
          {month < thisMonth && (
            <>
              <Link href={`/dashboard?month=${shiftMonth(month, 1)}`} className="underline">Next →</Link>
              <Link href="/dashboard" className="underline">Today</Link>
            </>
          )}
        </nav>
      </header>

      {/* wireframe: [+ expense] [+ income] [insights] */}
      <div className="grid grid-cols-3 gap-3">
        <Link href="/add?kind=expense" className="rounded border p-4 text-center">💸 Add expense</Link>
        <Link href="/add?kind=income" className="rounded border p-4 text-center">💰 Add income</Link>
        <Link href="/insights" className="rounded border p-4 text-center">💡 Insights</Link>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Spent" value={formatINR(s.expense)} tone="red" />
        <StatCard label="Earned" value={formatINR(s.income)} tone="green" />
        <StatCard label="Left" value={signed(s.net)} tone={s.net >= 0 ? "green" : "red"} />
      </div>

      <GoalCard goal={s.goal} net={s.net} daysLeft={daysLeftIn(month, todayISO())} />

      <InsightCard month={month} />

      <TransactionList month={month} />
    </div>
  );
}
