"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api-client";
import { formatINR } from "@/lib/money";
import { currentMonth, formatMonth, shiftMonth } from "@/lib/dates";
import { useInsight } from "@/lib/use-insight";
import { DashboardCharts } from "@/components/charts";
import { GoalCard, StatCard, changeText, signed } from "@/components/stat-cards";
import type { Summary, Tag } from "@/lib/types";

const inr = (rupees: number) => formatINR(rupees * 100); // facts are in whole rupees
const TONE = { good: "✅", neutral: "•", watch: "⚠️" } as const;

export function InsightsView({
  month,
  tag,
  summary: s,
  daysLeft,
}: {
  month: string;
  tag: string | null;
  summary: Summary;
  daysLeft: number | null;
}) {
  const router = useRouter();
  const { data, generating, error, generate } = useInsight(month, tag);
  const [tags, setTags] = useState<Tag[]>([]);

  useEffect(() => {
    api<{ tags: Tag[] }>("/api/tags").then((r) => setTags(r.tags)).catch(() => {});
  }, []);

  const href = (m: string, t: string | null) => `/insights?month=${m}${t ? `&tag=${t}` : ""}`;
  const f = data?.facts;
  const ai = data?.insight;

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      {/* Header: month, focus, PDF */}
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl font-bold">
          💡 {formatMonth(month)}
          {f?.focus && <span className="text-gray-500"> · {f.focus.tag}</span>}
        </h1>
        <a href={`/api/export?month=${month}`} className="underline">⬇ PDF</a>
        <Link href={href(shiftMonth(month, -1), tag)} className="underline">← Prev</Link>
        {month < currentMonth() && <Link href={href(shiftMonth(month, 1), tag)} className="underline">Next →</Link>}
        <select
          value={tag ?? ""}
          onChange={(e) => router.push(href(month, e.target.value || null))}
          className="rounded border p-1"
        >
          <option value="">All spending</option>
          {tags.map((t) => (
            <option key={t.id} value={t.id}>{t.emoji} {t.name}</option>
          ))}
        </select>
      </header>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {!data && !error && <p>Crunching your numbers…</p>}

      {data && !data.enoughData && (
        <p className="text-gray-600">
          Not enough data yet — add at least 3 entries {f?.focus ? "with this tag" : "this month"} to unlock AI
          insights. <Link href="/add" className="underline">Add one</Link>
        </p>
      )}

      {/* ---------- AI report ---------- */}
      {data?.enoughData && (
        <>
          {generating && <p className="text-sm text-gray-500">{ai ? "Updating with your latest entries…" : "Thinking…"}</p>}
          {ai && (
            <article className="flex flex-col gap-5">
              <div>
                <h2 className="text-xl font-semibold">{ai.headline}</h2>
                {ai.summary && <p className="mt-2 text-gray-700">{ai.summary}</p>}
              </div>

              <div className="rounded border-2 p-4">
                <p className="text-sm text-gray-500">{ai.highlight.label}</p>
                <p className="text-3xl font-bold">{ai.highlight.value}</p>
                <p className="text-sm">{ai.highlight.detail}</p>
              </div>

              {ai.observations.length > 0 && (
                <section>
                  <h3 className="mb-2 font-semibold">👀 What we noticed</h3>
                  <ul className="flex flex-col gap-3">
                    {ai.observations.map((o, i) => (
                      <li key={i}>
                        <p className="font-medium">{TONE[o.tone]} {o.title}</p>
                        <p className="text-gray-700">{o.detail}</p>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {ai.tips.length > 0 && (
                <section>
                  <h3 className="mb-2 font-semibold">👉 Try this</h3>
                  <ol className="flex list-decimal flex-col gap-3 pl-5">
                    {ai.tips.map((t, i) => (
                      <li key={i}>
                        <p className="font-medium">{t.title}</p>
                        <p className="text-gray-700">{t.detail}</p>
                      </li>
                    ))}
                  </ol>
                </section>
              )}
            </article>
          )}
        </>
      )}

      {/* ---------- Your numbers (computed, not AI) ---------- */}
      <h2 className="mt-4 text-xl font-semibold">📊 Your numbers</h2>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <StatCard label="Income" value={formatINR(s.income)} sub={changeText(s.change.income)} tone="green" />
        <StatCard label="Expenses" value={formatINR(s.expense)} sub={changeText(s.change.expense)} tone="red" />
        <StatCard label="Net" value={signed(s.net)} tone={s.net >= 0 ? "green" : "red"} />
        <StatCard label="🏦 Bank balance" value={signed(s.balances.bank)} sub="tracked, all time" />
        <StatCard label="💵 Cash balance" value={signed(s.balances.cash)} sub="tracked, all time" />
      </div>

      <GoalCard goal={s.goal} net={s.net} daysLeft={daysLeft} />

      {f &&
        (f.focus ? (
          <section className="rounded border p-4">
            <h3 className="mb-2 font-semibold">{f.focus.tag}: last 6 months</h3>
            <table className="w-full text-sm">
              <tbody>
                {f.focus.monthly.map((m) => (
                  <tr key={m.month}><td>{m.month}</td><td className="text-right">{inr(m.amount)}</td></tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-sm text-gray-600">
              This month: {f.focus.thisMonth.count} entries · avg {inr(f.focus.thisMonth.average)} · largest{" "}
              {inr(f.focus.thisMonth.largest)} · {f.focus.thisMonth.sharePctOfAll}% of all {f.focus.kind}
            </p>
          </section>
        ) : (
          <section className="rounded border p-4">
            <h3 className="mb-2 font-semibold">📅 Compared to…</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-500">
                    <th></th><th>This month</th><th>Last month{f.isCurrentMonth ? " (same days)" : ""}</th><th>Last year</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Spent</td>
                    <td>{inr(f.totals.expense)}</td>
                    <td>
                      {inr(f.totals.lastMonthExpenseComparable)}
                      {f.totals.expenseChangePct !== null && ` (${f.totals.expenseChangePct > 0 ? "+" : ""}${f.totals.expenseChangePct}%)`}
                    </td>
                    <td>{f.yearAgo ? inr(f.yearAgo.expense) : "—"}</td>
                  </tr>
                  <tr>
                    <td>Earned</td>
                    <td>{inr(f.totals.income)}</td>
                    <td>{inr(f.totals.lastMonthIncome)}</td>
                    <td>{f.yearAgo ? inr(f.yearAgo.income) : "—"}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            {f.pace.projectedMonthExpense !== null && (
              <p className="mt-2 text-sm text-gray-600">
                Day {f.daysElapsed} of {f.daysInMonth} · averaging {inr(f.pace.avgDailySpend)}/day · on track to
                spend {inr(f.pace.projectedMonthExpense)} this month
              </p>
            )}
          </section>
        ))}

      {s.count > 0 && <DashboardCharts summary={s} />}

      <p className="text-xs text-gray-500">
        AI insights are generated from your totals, and every number is checked against your real data. To guess
        tags, the AI may see an entry&apos;s title when Nook hasn&apos;t seen it before. The AI can make mistakes.
        {data?.generatedAt && ` Updated ${new Date(data.generatedAt).toLocaleString("en-IN")}.`}
        {data?.enoughData && !generating && (data.stale || error) && (
          <button onClick={generate} className="ml-2 underline">Try again</button>
        )}
      </p>
    </div>
  );
}
