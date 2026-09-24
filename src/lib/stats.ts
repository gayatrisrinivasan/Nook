import type { SupabaseClient } from "@supabase/supabase-js";
import { getSummary } from "@/lib/summary";
import { formatMonth, monthRange, shiftMonth, todayISO } from "@/lib/dates";
import { INTERESTS } from "@/lib/constants";
import { currencyOf } from "@/lib/currency";
import type { Kind, Method } from "@/lib/types";

// The AI never sees raw transactions or notes — only these pre-computed facts.
// All numbers are calculated here, in code, so the model can't get the maths wrong.
// Amounts in the output are WHOLE MAJOR UNITS (easier for the model than minor units).

type Row = {
  kind: Kind;
  amount: number; // paise
  method: Method;
  occurred_on: string;
  tag_id: string | null;
  tag: { name: string; is_salary: boolean; is_savings: boolean } | null;
};

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const SMALL_SPEND = 20_000; // 200 major units, in minor units
const WEEKS_PER_MONTH = 4.345;
// Never suggest cutting these — at most "review a bill that went up"
const ESSENTIAL = /rent|bill|health|medic|pharma|education|school|college|fee|emi|loan|insurance|tax/i;

const rs = (minor: number) => Math.round(minor / 100);
const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 1000) / 10 : 0);
const change = (cur: number, prev: number) => (prev ? Math.round(((cur - prev) / prev) * 1000) / 10 : null);
const sum = (list: Row[]) => list.reduce((a, t) => a + t.amount, 0);
const inMonth = (m: string) => (t: Row) => t.occurred_on.startsWith(m);
const tagName = (t: Row) => t.tag?.name ?? "Untagged";

export type Facts = NonNullable<Awaited<ReturnType<typeof computeFacts>>>;

// Returns null if tagId is given but isn't one of the user's tags
export async function computeFacts(
  supabase: SupabaseClient,
  userId: string,
  month: string,
  tagId: string | null = null
) {
  let focusTag: { id: string; name: string; kind: Kind } | null = null;
  if (tagId) {
    const { data } = await supabase
      .from("tags").select("id, name, kind").eq("id", tagId).eq("user_id", userId).maybeSingle();
    if (!data) return null;
    focusTag = data;
  }

  const sixMonthsStart = monthRange(shiftMonth(month, -5)).start;
  const last3Start = monthRange(shiftMonth(month, -2)).start;
  const { end } = monthRange(month);
  const yearAgo = monthRange(shiftMonth(month, -12));

  const [summary, txRes, yaRes, profileRes] = await Promise.all([
    getSummary(supabase, userId, month),
    supabase
      .from("transactions")
      .select("kind, amount, method, occurred_on, tag_id, tag:tags(name, is_salary, is_savings)")
      .eq("user_id", userId)
      .gte("occurred_on", sixMonthsStart)
      .lt("occurred_on", end)
      .limit(5000),
    supabase
      .from("transactions")
      .select("kind, amount")
      .eq("user_id", userId)
      .gte("occurred_on", yearAgo.start)
      .lt("occurred_on", yearAgo.end),
    supabase.from("profiles").select("interests, currency").eq("id", userId).single(),
  ]);
  if (txRes.error) throw txRes.error;
  if (yaRes.error) throw yaRes.error;

  // Moving money to Savings isn't spending, so it stays out of every spending
  // figure the model sees — matching what `summary` already reports.
  const rows = ((txRes.data ?? []) as unknown as Row[]).filter((t) => !t.tag?.is_savings);
  const cur = rows.filter(inMonth(month));
  const prev = rows.filter(inMonth(shiftMonth(month, -1)));
  const curExpenses = cur.filter((t) => t.kind === "expense");

  // ---- Pace (is the month still running?) ----
  const today = todayISO();
  const isCurrentMonth = today.startsWith(month);
  const [y, m] = month.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const daysElapsed = isCurrentMonth ? Number(today.slice(8)) : daysInMonth;
  const projectedExpense = isCurrentMonth ? (summary.expense / daysElapsed) * daysInMonth : null;

  // Fair comparison: mid-month, compare against the SAME days of last month
  const prevComparable = isCurrentMonth
    ? prev.filter((t) => Number(t.occurred_on.slice(8)) <= daysElapsed)
    : prev;
  const prevComparableExpense = sum(prevComparable.filter((t) => t.kind === "expense"));

  // ---- Which tags moved the most vs last month ----
  const expenseByTag = (list: Row[]) => {
    const map = new Map<string, number>();
    for (const t of list) if (t.kind === "expense") map.set(tagName(t), (map.get(tagName(t)) ?? 0) + t.amount);
    return map;
  };
  const curTags = expenseByTag(cur);
  const prevTags = expenseByTag(prevComparable);
  const tagChanges = [...new Set([...curTags.keys(), ...prevTags.keys()])]
    .map((tag) => {
      const a = curTags.get(tag) ?? 0;
      const b = prevTags.get(tag) ?? 0;
      return { tag, thisMonth: rs(a), lastMonth: rs(b), changePct: change(a, b), delta: Math.abs(a - b) };
    })
    .sort((p, q) => q.delta - p.delta)
    .slice(0, 5)
    .map(({ delta: _delta, ...rest }) => rest);

  // ---- Biggest single expenses this month ----
  const largestExpenses = [...curExpenses]
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 3)
    .map((t) => ({ tag: tagName(t), amount: rs(t.amount), date: t.occurred_on }));

  // ---- Small frequent spends ("latte factor") ----
  const small = curExpenses.filter((t) => t.amount < SMALL_SPEND);

  // ---- Weekday pattern (last 3 months) ----
  const dayTotals = Array<number>(7).fill(0);
  for (const t of rows) {
    if (t.kind === "expense" && t.occurred_on >= last3Start) {
      dayTotals[new Date(`${t.occurred_on}T00:00:00Z`).getUTCDay()] += t.amount;
    }
  }
  const weekTotal = dayTotals.reduce((a, b) => a + b, 0);
  const weekdays = weekTotal
    ? {
        basis: "last 3 months",
        topDay: DAYS[dayTotals.indexOf(Math.max(...dayTotals))],
        weekendSharePct: pct(dayTotals[0] + dayTotals[6], weekTotal),
        weekendBaselinePct: 28.6, // 2 of 7 days
        byDayPct: Object.fromEntries(DAYS.map((d, i) => [d, pct(dayTotals[i], weekTotal)])),
      }
    : null;

  // ---- Recurring payments: same tag + same amount in 2+ of the last 3 months ----
  const groups = new Map<string, { tag: string; amount: number; months: Set<string> }>();
  for (const t of rows) {
    if (t.kind !== "expense" || t.occurred_on < last3Start) continue;
    const key = `${t.tag_id ?? "none"}|${t.amount}`;
    const g = groups.get(key) ?? { tag: tagName(t), amount: t.amount, months: new Set<string>() };
    g.months.add(t.occurred_on.slice(0, 7));
    groups.set(key, g);
  }
  const recurring = [...groups.values()]
    .filter((g) => g.months.size >= 2)
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5)
    .map((g) => ({ tag: g.tag, amount: rs(g.amount), monthsSeen: g.months.size }));

  // ---- Same month last year ----
  const ya = (yaRes.data ?? []) as { kind: Kind; amount: number }[];
  const yearAgoTotals = ya.length
    ? {
        income: rs(ya.filter((t) => t.kind === "income").reduce((a, t) => a + t.amount, 0)),
        expense: rs(ya.filter((t) => t.kind === "expense").reduce((a, t) => a + t.amount, 0)),
      }
    : null;

  // ---- Saving goal ----
  const goal = summary.goal.target
    ? {
        target: rs(summary.goal.target),
        savedSoFar: rs(summary.goal.saved),
        pct: summary.goal.pct,
        projectedSavings: projectedExpense !== null ? rs(summary.income - projectedExpense) : null,
      }
    : null;

  // ---- Optional: deep-dive on one tag ----
  let focus = null;
  if (focusTag) {
    const ft = focusTag; // stable reference for closures below
    const tagRows = rows.filter((t) => t.tag_id === ft.id);
    const curTag = tagRows.filter(inMonth(month));
    const curTotal = sum(curTag);
    const kindTotal = ft.kind === "expense" ? summary.expense : summary.income;
    focus = {
      tag: ft.name,
      kind: ft.kind,
      entries6m: tagRows.length,
      thisMonth: {
        total: rs(curTotal),
        count: curTag.length,
        average: curTag.length ? rs(curTotal / curTag.length) : 0,
        largest: rs(Math.max(0, ...curTag.map((t) => t.amount))),
        sharePctOfAll: pct(curTotal, kindTotal),
      },
      monthly: [5, 4, 3, 2, 1, 0].map((i) => {
        const mm = shiftMonth(month, -i);
        return { month: formatMonth(mm, "short"), amount: rs(sum(tagRows.filter(inMonth(mm)))) };
      }),
    };
  }

  // ---- Grounded numbers for tips, so the AI never invents tiny or odd amounts ----
  // Anything under minTipAmount in a tip is filtered out (see lib/insight-filter.ts).
  const minMonthlyAmount = Math.max(300, rs(summary.expense * 0.03));
  const minTipAmount = Math.max(50, Math.round(minMonthlyAmount / WEEKS_PER_MONTH));
  const scale = isCurrentMonth ? daysInMonth / daysElapsed : 1; // project partial months

  // Realistic "cut X% of this tag" options, only for big non-essential tags
  const levers = summary.byTag.expense
    .filter((t) => t.tag_id && t.share >= 10 && !ESSENTIAL.test(t.name))
    .slice(0, 3)
    .map((t) => {
      const monthly = t.total * scale;
      return {
        tag: t.name,
        expectedMonthly: rs(monthly),
        cut10: { perMonth: rs(monthly * 0.1), perWeek: rs((monthly * 0.1) / WEEKS_PER_MONTH) },
        cut20: { perMonth: rs(monthly * 0.2), perWeek: rs((monthly * 0.2) / WEEKS_PER_MONTH) },
      };
    })
    .filter((l) => l.cut20.perMonth >= minMonthlyAmount);

  // What's left to hit the saving goal (current month only)
  const goalRemaining = summary.goal.target ? Math.max(summary.goal.target - summary.goal.saved, 0) : 0;
  const daysLeft = daysInMonth - daysElapsed;
  const goalGap =
    !summary.goal.target || !isCurrentMonth || goalRemaining === 0
      ? null
      : rs(goalRemaining) < minMonthlyAmount
        ? { nearlyThere: true, remaining: rs(goalRemaining) }
        : {
            nearlyThere: false,
            remaining: rs(goalRemaining),
            daysLeft,
            perWeekNeeded: rs(goalRemaining / Math.max(1, daysLeft / 7)),
          };

  const interestKeys: string[] = profileRes.data?.interests ?? [];

  return {
    currency: currencyOf(profileRes.data?.currency),
    period: formatMonth(month),
    isCurrentMonth,
    daysElapsed,
    daysInMonth,
    interests: INTERESTS.filter((i) => interestKeys.includes(i.key)).map((i) => i.label),
    totals: {
      entries: summary.count,
      income: rs(summary.income),
      expense: rs(summary.expense),
      net: rs(summary.net),
      lastMonthIncome: rs(summary.prev.income),
      lastMonthExpense: rs(summary.prev.expense),
      savings: rs(summary.savings),
      lastMonthSavings: rs(summary.prev.savings),
      comparedTo: isCurrentMonth ? "same days last month" : "full last month",
      lastMonthExpenseComparable: rs(prevComparableExpense),
      expenseChangePct: change(summary.expense, prevComparableExpense),
      incomeChangePct: summary.change.income,
    },
    pace: {
      avgDailySpend: rs(summary.expense / daysElapsed),
      projectedMonthExpense: projectedExpense !== null ? rs(projectedExpense) : null,
    },
    topExpenseTags: summary.byTag.expense
      .slice(0, 6)
      .map((t) => ({ tag: t.name, amount: rs(t.total), sharePct: t.share, count: t.count })),
    topIncomeTags: summary.byTag.income
      .slice(0, 3)
      .map((t) => ({ tag: t.name, amount: rs(t.total), sharePct: t.share })),
    tagChanges,
    largestExpenses,
    smallSpends: { under: 200, count: small.length, total: rs(sum(small)) },
    methods: {
      bankExpense: rs(summary.byMethod.bank.expense),
      cashExpense: rs(summary.byMethod.cash.expense),
      cashSharePct: pct(summary.byMethod.cash.expense, summary.expense),
    },
    weekdays,
    recurring,
    salaryReceivedThisMonth: cur.some((t) => t.kind === "income" && t.tag?.is_salary),
    goal,
    goalGap,
    levers,
    minTipAmount,
    yearAgo: yearAgoTotals,
    trend6: summary.trend.map((t) => ({
      month: formatMonth(t.month, "short"),
      income: rs(t.income),
      expense: rs(t.expense),
      savings: rs(t.savings),
    })),
    focus,
  };
}
