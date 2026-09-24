"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api-client";
import { formatINR } from "@/lib/money";
import { currentMonth, formatMonth, shiftMonth } from "@/lib/dates";
import type { Facts } from "@/lib/stats";
import type { Insight } from "@/lib/groq";
import type { Tag } from "@/lib/types";

type State = {
  facts: Facts;
  insight: Insight | null;
  generatedAt: string | null;
  stale: boolean;
  enoughData: boolean;
};

const inr = (rupees: number) => formatINR(rupees * 100); // facts are in whole rupees
const TONE = { good: "✅", neutral: "•", watch: "⚠️" } as const;

export function InsightsView({ month, tag }: { month: string; tag: string | null }) {
  const router = useRouter();
  const [data, setData] = useState<State | null>(null);
  const [tags, setTags] = useState<Tag[]>([]);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const href = (m: string, t: string | null) => `/insights?month=${m}${t ? `&tag=${t}` : ""}`;

  const generate = useCallback(async () => {
    setGenerating(true);
    setError(null);
    try {
      const r = await api<{ insight: Insight; generatedAt: string }>("/api/insights", {
        method: "POST",
        json: { month, ...(tag && { tag }) },
      });
      setData((d) => d && { ...d, insight: r.insight, generatedAt: r.generatedAt, stale: false });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setGenerating(false);
    }
  }, [month, tag]);

  // Load cached insight + facts; auto-generate if missing or outdated
  useEffect(() => {
    let cancelled = false;
    const qs = new URLSearchParams({ month, ...(tag && { tag }) });
    api<State>(`/api/insights?${qs}`)
      .then((d) => {
        if (cancelled) return;
        setData(d);
        if (d.enoughData && d.stale) generate();
      })
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [month, tag, generate]);

  useEffect(() => {
    api<{ tags: Tag[] }>("/api/tags").then((r) => setTags(r.tags)).catch(() => {});
  }, []);

  const f = data?.facts;
  const ai = data?.insight;

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      {/* Header: month + focus selector */}
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl font-bold">
          Insights · {formatMonth(month)}
          {f?.focus && <span className="text-gray-500"> · {f.focus.tag}</span>}
        </h1>
        <Link href={href(shiftMonth(month, -1), tag)} className="underline">← Prev</Link>
        {month < currentMonth() && (
          <Link href={href(shiftMonth(month, 1), tag)} className="underline">Next →</Link>
        )}
        <select
          value={tag ?? ""}
          onChange={(e) => router.push(href(month, e.target.value || null))}
          className="rounded border p-1"
        >
          <option value="">All spending</option>
          {tags.map((t) => (
            <option key={t.id} value={t.id}>{t.name} ({t.kind})</option>
          ))}
        </select>
      </header>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {!data && !error && <p>Crunching your numbers…</p>}

      {data && !data.enoughData && (
        <p className="text-gray-600">
          Not enough data yet — add at least 3 entries {f?.focus ? "with this tag" : "this month"} and
          come back. <Link href="/add" className="underline">Add one</Link>
        </p>
      )}

      {/* ---------- AI section ---------- */}
      {data?.enoughData && (
        <>
          {generating && <p className="text-sm text-gray-500">{ai ? "Updating with your latest entries…" : "Thinking…"}</p>}

          {ai && (
            <article className="flex flex-col gap-5">
              <div>
                <h2 className="text-xl font-semibold">{ai.headline}</h2>
                <p className="mt-2 text-gray-700">{ai.summary}</p>
              </div>

              {/* wireframe: the highlighted box */}
              <div className="rounded border-2 p-4">
                <p className="text-sm text-gray-500">{ai.highlight.label}</p>
                <p className="text-3xl font-bold">{ai.highlight.value}</p>
                <p className="text-sm">{ai.highlight.detail}</p>
              </div>

              <section>
                <h3 className="mb-2 font-semibold">What we noticed</h3>
                <ul className="flex flex-col gap-3">
                  {ai.observations.map((o, i) => (
                    <li key={i}>
                      <p className="font-medium">{TONE[o.tone]} {o.title}</p>
                      <p className="text-gray-700">{o.detail}</p>
                    </li>
                  ))}
                </ul>
              </section>

              <section>
                <h3 className="mb-2 font-semibold">Try this</h3>
                <ol className="flex list-decimal flex-col gap-3 pl-5">
                  {ai.tips.map((t, i) => (
                    <li key={i}>
                      <p className="font-medium">{t.title}</p>
                      <p className="text-gray-700">{t.detail}</p>
                    </li>
                  ))}
                </ol>
              </section>
            </article>
          )}
        </>
      )}

      {/* ---------- Hard numbers (computed, not AI) ---------- */}
      {f && (
        <>
          {f.focus ? (
            <section className="rounded border p-4">
              <h3 className="mb-2 font-semibold">{f.focus.tag} — last 6 months</h3>
              <table className="w-full text-sm">
                <tbody>
                  {f.focus.monthly.map((m) => (
                    <tr key={m.month}><td>{m.month}</td><td className="text-right">{inr(m.amount)}</td></tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-sm text-gray-600">
                This month: {f.focus.thisMonth.count} entries · avg {inr(f.focus.thisMonth.average)} ·
                largest {inr(f.focus.thisMonth.largest)} · {f.focus.thisMonth.sharePctOfAll}% of all {f.focus.kind}
              </p>
            </section>
          ) : (
            <section className="rounded border p-4">
              <h3 className="mb-2 font-semibold">Compared to…</h3>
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
              {f.pace.projectedMonthExpense !== null && (
                <p className="mt-2 text-sm text-gray-600">
                  Day {f.daysElapsed} of {f.daysInMonth} · averaging {inr(f.pace.avgDailySpend)}/day · on
                  track to spend {inr(f.pace.projectedMonthExpense)} this month
                </p>
              )}
            </section>
          )}

          {/* wireframe: green / red / black lines at the bottom */}
          <footer className="flex flex-wrap gap-6 border-t pt-4">
            <span className="text-green-600">+{inr(f.totals.income)} in</span>
            <span className="text-red-600">−{inr(f.totals.expense)} out</span>
            <span>{f.totals.net < 0 ? "−" : ""}{inr(Math.abs(f.totals.net))} net</span>
          </footer>

          <p className="text-xs text-gray-500">
            AI insights are generated from your totals only. Your notes never leave Nook. The AI can
            make mistakes, so double-check anything important.
            {data?.generatedAt && ` Updated ${new Date(data.generatedAt).toLocaleString("en-IN")}.`}
            {data?.enoughData && !generating && (data.stale || error) && (
              <button onClick={generate} className="ml-2 underline">Try again</button>
            )}
          </p>
        </>
      )}
    </div>
  );
}
