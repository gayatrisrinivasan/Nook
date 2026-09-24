"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api-client";
import { formatMoney } from "@/lib/money";
import { useCurrency } from "@/lib/currency-context";
import { currentMonth, formatMonth, shiftMonth } from "@/lib/dates";
import { useInsight } from "@/lib/use-insight";
import { DashboardCharts } from "@/components/charts";
import type { Summary, Tag } from "@/lib/types";
import { Amount } from "@/components/ui/amount";
import { BarChart, type BarDatum } from "@/components/ui/bar-chart";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { InsightCard } from "@/components/ui/insight-card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { StatCard } from "@/components/ui/stat-card";
import { TopBar } from "@/components/ui/top-bar";
import { useIsDesktop } from "@/lib/use-is-desktop";

const changeText = (pct: number | null) =>
  pct === null ? "no data last month" : pct === 0 ? "same as last month" : `${Math.abs(pct)}% ${pct > 0 ? "more" : "less"} than last month`;
const OBSERVATION_EYEBROW = { good: "Going well", neutral: "Pattern", watch: "Worth a look" } as const;

// The month's days fall into calendar weeks 1-5; bars read better than 30 daily ticks.
function weeklySpend(daily: Summary["daily"]): BarDatum[] {
  const weeks: number[] = [];
  for (const d of daily) {
    const i = Math.floor((Number(d.day.slice(8)) - 1) / 7);
    weeks[i] = (weeks[i] ?? 0) + d.expense;
  }
  return [...weeks].map((v, i) => ({ label: `W${i + 1}`, value: (v ?? 0) / 100 }));
}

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
  const { data, generating, error, generate } = useInsight(month, tag);
  const [tags, setTags] = useState<Tag[]>([]);
  const [week, setWeek] = useState<number | undefined>(undefined);
  const desktop = useIsDesktop();
  const currency = useCurrency();
  // Facts arrive in whole major units; everything else in the summary is minor units.
  const fact = (major: number) => formatMoney(major * 100, currency.code);

  useEffect(() => {
    api<{ tags: Tag[] }>("/api/tags").then((r) => setTags(r.tags)).catch(() => {});
  }, []);

  const href = (m: string, t: string | null) => `/insights?month=${m}${t ? `&tag=${t}` : ""}`;
  const f = data?.facts;
  const ai = data?.insight;
  const isCurrent = month === currentMonth();
  const weeks = weeklySpend(s.daily);
  const selected = week ?? weeks.length - 1;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <TopBar
        eyebrow={f?.focus ? f.focus.tag : "Insights"}
        title={formatMonth(month)}
        actions={
          <>
            <IconButton icon="chevron-left" label="Previous month" href={href(shiftMonth(month, -1), tag)} />
            <IconButton
              icon="chevron-right"
              label="Next month"
              disabled={isCurrent}
              href={isCurrent ? undefined : href(shiftMonth(month, 1), tag)}
            />
            {/* plain anchor, not a Link: it's a file download, not a page */}
            <IconButton icon="download" label="Export PDF" href={`/api/export?month=${month}`} download />
          </>
        }
      />

      <nav style={{ display: "flex", gap: 8, overflowX: "auto", margin: "0 -4px", padding: "2px 4px" }}>
        <Chip href={href(month, null)} selected={!tag}>
          All spending
        </Chip>
        {tags.map((t) => (
          <Chip key={t.id} href={href(month, t.id)} selected={tag === t.id} emoji={t.emoji}>
            {t.name}
          </Chip>
        ))}
      </nav>

      <div className="nook-stat-row">
        <StatCard label="Income" value={s.income / 100} currency={currency.symbol} tone="sage" icon="arrow-down-left" />
        <StatCard label="Spent" value={s.expense / 100} currency={currency.symbol} tone="sand" icon="arrow-up-right" />
        <StatCard label="Saved" value={s.savings / 100} currency={currency.symbol} tone="lilac" icon="piggy-bank" />
        <StatCard label="Balance" value={s.balances.total / 100} currency={currency.symbol} tone="inverse" icon={null} />
      </div>

      {error && <p style={{ margin: 0, fontSize: 14, color: "var(--negative)" }}>{error}</p>}

      <div className="nook-split-wide">
        {/* ---------- Your numbers (computed, not AI) ---------- */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <Card padding="lg" style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            <div>
              <div style={{ fontSize: 14, color: "var(--text-secondary)", marginBottom: 8 }}>
                Spent in {formatMonth(month)}
              </div>
              <Amount value={s.expense / 100} currency={currency.symbol} size="display" />
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  marginTop: 10,
                  fontSize: 14,
                  color: "var(--text-secondary)",
                }}
              >
                {s.change.expense !== null && s.change.expense !== 0 && (
                  <Icon
                    name={s.change.expense < 0 ? "arrow-down" : "arrow-up-right"}
                    size={16}
                    color={s.change.expense < 0 ? "var(--positive)" : "var(--negative)"}
                  />
                )}
                <span>{changeText(s.change.expense)}</span>
              </div>
            </div>
            {weeks.length > 0 && (
              <>
                <BarChart
                  data={weeks}
                  highlight={selected}
                  onSelect={setWeek}
                  height={desktop ? 180 : 140}
                  formatValue={(v) => formatMoney(v * 100, currency.code)}
                />
                <div style={{ fontSize: 14, color: "var(--text-secondary)" }}>
                  Week {selected + 1}: {formatMoney((weeks[selected]?.value ?? 0) * 100, currency.code)}
                </div>
              </>
            )}
          </Card>

          {s.byTag.expense.length > 0 && (
            <Card padding="lg" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <div style={{ fontSize: 17, fontWeight: 600 }}>Where it went</div>
              {s.byTag.expense.slice(0, 6).map((t) => (
                <ProgressBar
                  key={t.tag_id ?? "untagged"}
                  label={`${t.emoji} ${t.name}`}
                  value={t.total / 100}
                  max={s.expense / 100}
                  currency={currency.symbol}
                />
              ))}
            </Card>
          )}

          {f && (
            <Card padding="lg" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {f.focus ? (
                <>
                  <div style={{ fontSize: 17, fontWeight: 600 }}>{f.focus.tag}: last 6 months</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {f.focus.monthly.map((m) => (
                      <div
                        key={m.month}
                        style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontSize: 15 }}
                      >
                        <span style={{ color: "var(--text-secondary)" }}>{m.month}</span>
                        <Amount value={m.amount} currency={currency.symbol} size="md" />
                      </div>
                    ))}
                  </div>
                  <p style={{ margin: 0, fontSize: 14, color: "var(--text-secondary)" }}>
                    This month: {f.focus.thisMonth.count} entries · avg {fact(f.focus.thisMonth.average)} · largest{" "}
                    {fact(f.focus.thisMonth.largest)} · {f.focus.thisMonth.sharePctOfAll}% of all {f.focus.kind}
                  </p>
                </>
              ) : (
                <>
                  <div style={{ fontSize: 17, fontWeight: 600 }}>Compared to…</div>
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 15 }}>
                      <thead>
                        <tr style={{ textAlign: "left", color: "var(--text-secondary)", fontSize: 13, fontWeight: 500 }}>
                          <th style={{ padding: "0 0 8px" }} />
                          <th style={{ padding: "0 0 8px" }}>This month</th>
                          <th style={{ padding: "0 0 8px" }}>Last month{f.isCurrentMonth ? " (same days)" : ""}</th>
                          <th style={{ padding: "0 0 8px" }}>Last year</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td style={{ padding: "8px 0", borderTop: "1px solid var(--border-subtle)" }}>Spent</td>
                          <td style={{ padding: "8px 0", borderTop: "1px solid var(--border-subtle)" }}>
                            {fact(f.totals.expense)}
                          </td>
                          <td style={{ padding: "8px 0", borderTop: "1px solid var(--border-subtle)" }}>
                            {fact(f.totals.lastMonthExpenseComparable)}
                            {f.totals.expenseChangePct !== null &&
                              ` (${f.totals.expenseChangePct > 0 ? "+" : ""}${f.totals.expenseChangePct}%)`}
                          </td>
                          <td style={{ padding: "8px 0", borderTop: "1px solid var(--border-subtle)" }}>
                            {f.yearAgo ? fact(f.yearAgo.expense) : "—"}
                          </td>
                        </tr>
                        <tr>
                          <td style={{ padding: "8px 0", borderTop: "1px solid var(--border-subtle)" }}>Earned</td>
                          <td style={{ padding: "8px 0", borderTop: "1px solid var(--border-subtle)" }}>
                            {fact(f.totals.income)}
                          </td>
                          <td style={{ padding: "8px 0", borderTop: "1px solid var(--border-subtle)" }}>
                            {fact(f.totals.lastMonthIncome)}
                          </td>
                          <td style={{ padding: "8px 0", borderTop: "1px solid var(--border-subtle)" }}>
                            {f.yearAgo ? fact(f.yearAgo.income) : "—"}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  {f.pace.projectedMonthExpense !== null && (
                    <p style={{ margin: 0, fontSize: 14, color: "var(--text-secondary)" }}>
                      Day {f.daysElapsed} of {f.daysInMonth} · averaging {fact(f.pace.avgDailySpend)}/day · on track to
                      spend {fact(f.pace.projectedMonthExpense)} this month
                    </p>
                  )}
                </>
              )}
            </Card>
          )}

          {s.count > 0 && <DashboardCharts summary={s} />}
        </div>

        {/* ---------- AI report ---------- */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {!data && !error && (
            <InsightCard tone="surface" title="Crunching your numbers…" />
          )}

          {data && !data.enoughData && (
            <InsightCard tone="surface" title="Not enough data yet">
              Add at least 3 entries {f?.focus ? "with this tag" : "this month"} to unlock AI insights.{" "}
              <Link href="/add" style={{ color: "var(--text-primary)", fontWeight: 600 }}>
                Add one
              </Link>
              .
            </InsightCard>
          )}

          {data?.enoughData && !ai && generating && <InsightCard tone="surface" title="Thinking…" />}

          {ai && (
            <>
              <InsightCard title={ai.headline}>
                <span style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {ai.summary && <span>{ai.summary}</span>}
                  <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                    <span style={{ fontSize: 13 }}>{ai.highlight.label}</span>
                    <span
                      style={{
                        fontSize: 28,
                        fontWeight: 700,
                        letterSpacing: "-0.02em",
                        color: "var(--text-inverse)",
                      }}
                    >
                      {ai.highlight.value}
                    </span>
                    <span>{ai.highlight.detail}</span>
                  </span>
                </span>
              </InsightCard>

              {ai.observations.map((o, i) => (
                <InsightCard key={`o${i}`} tone="surface" eyebrow={OBSERVATION_EYEBROW[o.tone]} title={o.title}>
                  {o.detail}
                </InsightCard>
              ))}

              {ai.tips.map((t, i) => (
                <InsightCard key={`t${i}`} tone="surface" eyebrow="Try this" title={t.title}>
                  {t.detail}
                </InsightCard>
              ))}

              {generating && (
                <p style={{ margin: 0, fontSize: 13, color: "var(--text-secondary)" }}>
                  Updating with your latest entries…
                </p>
              )}
            </>
          )}

          <Card padding="md" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {s.goal.target ? (
              <>
                <ProgressBar
                  label="Savings goal"
                  value={s.goal.saved / 100}
                  max={s.goal.target / 100}
                  currency={currency.symbol}
                />
                <p style={{ margin: 0, fontSize: 14, color: "var(--text-secondary)" }}>
                  {(s.goal.pct ?? 0) >= 100
                    ? "Goal reached this month."
                    : `${s.goal.pct ?? 0}% there${
                        daysLeft !== null ? ` · ${daysLeft} day${daysLeft === 1 ? "" : "s"} left` : ""
                      }`}
                </p>
              </>
            ) : (
              <p style={{ margin: 0, fontSize: 15, color: "var(--text-secondary)" }}>
                No saving goal yet.{" "}
                <Link href="/settings" style={{ color: "var(--text-primary)", fontWeight: 600 }}>
                  Set one
                </Link>{" "}
                to track progress.
              </p>
            )}
          </Card>

          <p style={{ margin: 0, fontSize: 12, lineHeight: 1.5, color: "var(--text-tertiary)" }}>
            AI insights are generated from your totals, and every number is checked against your real data. To guess
            tags, the AI may see an entry&apos;s title when Nook hasn&apos;t seen it before. The AI can make mistakes.
            {data?.generatedAt && ` Updated ${new Date(data.generatedAt).toLocaleString("en-IN")}.`}
          </p>
          {data?.enoughData && !generating && (data.stale || error) && (
            <Button variant="outline" size="sm" onClick={generate} style={{ alignSelf: "flex-start" }}>
              Try again
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
