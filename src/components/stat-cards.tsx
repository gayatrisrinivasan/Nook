import Link from "next/link";
import { formatINR } from "@/lib/money";
import type { Summary } from "@/lib/types";

export const signed = (paise: number) => `${paise < 0 ? "−" : ""}${formatINR(Math.abs(paise))}`;
export const changeText = (pct: number | null) =>
  pct === null ? "no data last month" : `${pct > 0 ? "▲" : pct < 0 ? "▼" : "="} ${Math.abs(pct)}% vs last month`;

export function StatCard({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "green" | "red" }) {
  const color = tone === "green" ? "text-green-600" : tone === "red" ? "text-red-600" : "";
  return (
    <div className="rounded border p-3">
      <p className="text-sm text-gray-500">{label}</p>
      <p className={`text-xl font-semibold ${color}`}>{value}</p>
      {sub && <p className="text-xs text-gray-500">{sub}</p>}
    </div>
  );
}

export function GoalCard({ goal, net, daysLeft }: { goal: Summary["goal"]; net: number; daysLeft: number | null }) {
  if (!goal.target) {
    return (
      <p className="text-sm text-gray-500">
        🎯 No saving goal yet. <Link href="/settings" className="underline">Set one</Link> to track progress.
      </p>
    );
  }
  const pct = goal.pct ?? 0;
  const remaining = Math.max(goal.target - goal.saved, 0);

  return (
    <section className="rounded border p-4">
      <div className="flex items-baseline justify-between">
        <h2 className="font-semibold">🎯 Saving goal</h2>
        <span className="text-sm">{formatINR(goal.saved)} / {formatINR(goal.target)}</span>
      </div>
      <div
        className="mt-2 h-3 w-full overflow-hidden rounded-full bg-gray-200"
        role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}
      >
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

// Days left in `month` if it's the current month, else null
export function daysLeftIn(month: string, today: string) {
  if (!today.startsWith(month)) return null;
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate() - Number(today.slice(8));
}
