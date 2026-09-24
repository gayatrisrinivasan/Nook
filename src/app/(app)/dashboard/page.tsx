import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { MonthSchema } from "@/lib/schemas";
import { currentMonth, formatMonth, shiftMonth, todayISO } from "@/lib/dates";
import { formatINR } from "@/lib/money";
import { getSummary } from "@/lib/summary";
import type { Summary } from "@/lib/types";
import { DashboardCharts } from "./charts";
import { TransactionList } from "./transaction-list";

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

  // Days left in the month (only meaningful for the current month)
  const [y, mo] = month.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  const daysLeft = month === thisMonth ? daysInMonth - Number(todayISO().slice(8)) : null;

  return (
    <div className="flex flex-col gap-8">
      {/* Month switcher */}
      <header className="flex items-center justify-between">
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

      {/* Top actions — wireframe: [+ expense] [− income] [insights] */}
      <div className="grid grid-cols-3 gap-3">
        <Link href="/add?kind=expense" className="rounded border p-4 text-center">+ Add expense</Link>
        <Link href="/add?kind=income" className="rounded border p-4 text-center">+ Add income</Link>
        <Link href="/insights" className="rounded border p-4 text-center">💡 Insights</Link>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Card label="Income" value={formatINR(s.income)} sub={changeText(s.change.income)} tone="green" />
        <Card label="Expenses" value={formatINR(s.expense)} sub={changeText(s.change.expense)} tone="red" />
        <Card label="Net" value={signed(s.net)} tone={s.net >= 0 ? "green" : "red"} />
        <Card label="Bank balance" value={signed(s.balances.bank)} sub="tracked, all time" />
        <Card label="Cash balance" value={signed(s.balances.cash)} sub="tracked, all time" />
      </div>

      <GoalCard goal={s.goal} net={s.net} daysLeft={daysLeft} />

      {s.count === 0 ? (
        <p className="text-gray-500">
          No entries in {formatMonth(month)} yet. <Link href="/add" className="underline">Add one</Link>.
        </p>
      ) : (
        <DashboardCharts summary={s} />
      )}

      <TransactionList month={month} />
    </div>
  );
}

function GoalCard({ goal, net, daysLeft }: { goal: Summary["goal"]; net: number; daysLeft: number | null }) {
  if (!goal.target) {
    return (
      <p className="text-sm text-gray-500">
        No saving goal yet. <Link href="/settings" className="underline">Set one</Link> to track progress.
      </p>
    );
  }
  const pct = goal.pct ?? 0;
  const remaining = Math.max(goal.target - goal.saved, 0);

  return (
    <section className="rounded border p-4">
      <div className="flex items-baseline justify-between">
        <h2 className="font-semibold">Saving goal</h2>
        <span className="text-sm">{formatINR(goal.saved)} / {formatINR(goal.target)}</span>
      </div>
      <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-gray-200" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className={`h-full ${pct >= 100 ? "bg-green-600" : "bg-black"}`} style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-2 text-sm text-gray-600">
        {pct >= 100
          ? "🎉 Goal reached this month!"
          : `${pct}% · ${formatINR(remaining)} to go${daysLeft !== null ? ` · ${daysLeft} day${daysLeft === 1 ? "" : "s"} left` : ""}`}
        {net < 0 && " · you've spent more than you earned so far"}
      </p>
    </section>
  );
}

function Card({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "green" | "red" }) {
  const color = tone === "green" ? "text-green-600" : tone === "red" ? "text-red-600" : "";
  return (
    <div className="rounded border p-3">
      <p className="text-sm text-gray-500">{label}</p>
      <p className={`text-xl font-semibold ${color}`}>{value}</p>
      {sub && <p className="text-xs text-gray-500">{sub}</p>}
    </div>
  );
}

const signed = (paise: number) => `${paise < 0 ? "−" : ""}${formatINR(Math.abs(paise))}`;
const changeText = (pct: number | null) =>
  pct === null ? "no data last month" : `${pct > 0 ? "▲" : pct < 0 ? "▼" : "="} ${Math.abs(pct)}% vs last month`;
