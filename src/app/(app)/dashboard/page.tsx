import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { MonthSchema } from "@/lib/schemas";
import { APP_TZ, currentMonth, daysLeftIn, formatDay, formatMonth, shiftMonth, todayISO } from "@/lib/dates";
import { TX_COLUMNS } from "@/lib/tx";
import { getSummary } from "@/lib/summary";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { ProgressBar } from "@/components/ui/progress-bar";
import { SectionHead } from "@/components/ui/section-head";
import { StatCard } from "@/components/ui/stat-card";
import { TopBar } from "@/components/ui/top-bar";
import { TransactionRow } from "@/components/ui/transaction-row";
import { TaglessTint } from "@/lib/tag-color";
import { currencyOf } from "@/lib/currency";
import { capitalize, txTitle } from "@/lib/text";
import type { Summary, Transaction } from "@/lib/types";
import { InsightCard } from "./insight-card";

const hourFmt = new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: APP_TZ });

function greeting() {
  const h = Number(hourFmt.format(new Date()));
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

// A percentage change becomes a delta chip. `goodWhenFalling` flips which way is green:
// earning less is bad, spending less is good.
function delta(pct: number | null, goodWhenFalling: boolean) {
  if (pct === null || pct === 0) return {};
  const falling = pct < 0;
  return {
    delta: `${falling ? "−" : "+"}${Math.abs(pct)}%`,
    deltaDirection: (falling === goodWhenFalling ? "up" : "down") as "up" | "down",
  };
}

// Sparklines want at least two points, and a running balance rather than per-month net.
const sparkline = (values: number[]) => (values.length > 1 ? values : undefined);
const runningTotal = (trend: Summary["trend"]) =>
  trend.reduce<number[]>((acc, m) => [...acc, (acc.at(-1) ?? 0) + m.income - m.expense - m.savings], []);

// Kept deliberately light: actions, four numbers, goal, one AI insight, latest entries.
// Charts, balances and comparisons live on /insights; the full ledger on /activity.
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
  const [s, profileRes, recentRes] = await Promise.all([
    getSummary(supabase, userId, month),
    supabase.from("profiles").select("display_name, currency").eq("id", userId).single(),
    supabase
      .from("transactions")
      .select(TX_COLUMNS)
      .eq("user_id", userId)
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const name = profileRes.data?.display_name?.trim();
  const currency = currencyOf(profileRes.data?.currency);
  const recent = (recentRes.data ?? []) as unknown as Transaction[];
  const isCurrent = month === thisMonth;
  const daysLeft = daysLeftIn(month, todayISO());

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <TopBar
        eyebrow={name ? `${greeting()}, ${name}` : greeting()}
        title={`${formatMonth(month)} overview`}
        actions={
          <>
            <IconButton
              icon="chevron-left"
              label="Previous month"
              href={`/dashboard?month=${shiftMonth(month, -1)}`}
            />
            <IconButton
              icon="chevron-right"
              label="Next month"
              disabled={isCurrent}
              href={isCurrent ? undefined : `/dashboard?month=${shiftMonth(month, 1)}`}
            />
            {/* plain anchor, not a Link: it's a file download, not a page */}
            <IconButton icon="download" label="Export PDF" href={`/api/export?month=${month}`} download />
          </>
        }
      />

      <div className="nook-quick-actions">
        <QuickAction
          href="/add?kind=expense"
          icon="minus"
          variant="inverse"
          title="Add expense"
          sub="Log what you spent"
        />
        <QuickAction
          href="/add?kind=income"
          icon="plus"
          variant="inverse"
          title="Add income"
          sub="Salary, freelance, gifts"
        />
        <QuickAction
          className="nook-desktop-only"
          href={`/insights?month=${month}`}
          icon="sparkles"
          variant="inset"
          title="Insights"
          sub="See how this month is going"
        />
      </div>

      <div className="nook-stat-row">
        <StatCard
          label="Balance"
          currency={currency.symbol}
          value={s.balances.total / 100}
          tone="inverse"
          icon={null}
          trend={sparkline(runningTotal(s.trend))}
        />
        <StatCard
          label="Income"
          currency={currency.symbol}
          value={s.income / 100}
          tone="sage"
          icon="arrow-down-left"
          trend={sparkline(s.trend.map((m) => m.income / 100))}
          {...delta(s.change.income, false)}
        />
        <StatCard
          label="Spent"
          currency={currency.symbol}
          value={s.expense / 100}
          tone="sand"
          icon="arrow-up-right"
          trend={sparkline(s.trend.map((m) => m.expense / 100))}
          {...delta(s.change.expense, true)}
        />
        <StatCard
          label="Saved"
          value={s.savings / 100}
          currency={currency.symbol}
          tone="lilac"
          icon="piggy-bank"
          trend={sparkline(s.trend.map((m) => m.savings / 100))}
          {...delta(s.change.savings, false)}
        />
      </div>

      <div className="nook-split">
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <SectionHead title="Recent activity" action="See all" href="/activity" />
          {recent.length === 0 ? (
            <Card padding="lg" style={{ color: "var(--text-secondary)", fontSize: 15 }}>
              Nothing here yet.{" "}
              <Link href="/add" style={{ color: "var(--text-primary)", fontWeight: 600 }}>
                Add your first entry
              </Link>
              .
            </Card>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {recent.map((t) => (
                <Link key={t.id} href={`/add?edit=${t.id}`} style={{ textDecoration: "none", color: "inherit" }}>
                  <TransactionRow
                    title={txTitle(t)}
                    subtitle={t.tag?.name && capitalize(t.tag.name)}
                    amount={t.amount}
                    kind={t.kind}
                    currency={currency.symbol}
                    method={t.method}
                    emoji={t.tag?.emoji ?? TaglessTint.emoji}
                    color={t.tag?.color ?? TaglessTint.color}
                    meta={formatDay(t.occurred_on)}
                  />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <SectionHead title="This month" />
          <Card padding="md">
            {s.goal.target ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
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
                        isCurrent && daysLeft !== null
                          ? ` · ${daysLeft} day${daysLeft === 1 ? "" : "s"} left`
                          : ""
                      }`}
                  {s.net < 0 && " · you've spent more than you earned so far"}
                </p>
              </div>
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
          <InsightCard month={month} />
        </div>
      </div>
    </div>
  );
}

function QuickAction({
  href,
  icon,
  variant,
  title,
  sub,
  className,
}: {
  href: string;
  icon: "minus" | "plus" | "sparkles";
  variant: "inverse" | "inset";
  title: string;
  sub: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <Card
        href={href}
        padding="md"
        style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 14, height: "100%" }}
      >
        <span
          style={{
            width: 56,
            height: 56,
            borderRadius: "50%",
            display: "grid",
            placeItems: "center",
            background: variant === "inverse" ? "var(--surface-inverse)" : "var(--surface-inset)",
            color: variant === "inverse" ? "var(--text-inverse)" : "var(--text-primary)",
          }}
        >
          <Icon name={icon} size={22} />
        </span>
        <div>
          <div style={{ fontSize: 17, fontWeight: 600 }}>{title}</div>
          <div style={{ fontSize: 14, color: "var(--text-secondary)" }}>{sub}</div>
        </div>
      </Card>
    </div>
  );
}
