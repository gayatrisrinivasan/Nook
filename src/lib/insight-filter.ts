import type { Facts } from "@/lib/stats";
import type { Insight } from "@/lib/groq";

// Code-level quality gate for AI output. Runs AFTER the model replies,
// so even if the prompt is ignored, junk never reaches the user.

type Rejected = { title: string; reason: string };

const BANNED: [RegExp, string][] = [
  [/\btrack(ing)?\b[^.]*\b(expenses?|spending|finances)\b/i, "generic: they already track in Nook"],
  [/\b(create|make|set up|build|stick to) (a|your) budget\b/i, "generic budgeting filler"],
  [/\b(be (more )?mindful|keep an eye on|review your (spending|expenses)|be careful)\b/i, "too vague"],
  [/\b(financial (advis[eo]r|planner|expert)|consult)\b/i, "deflects instead of helping"],
  [/\b(invest(ing|ment)?|stocks?|shares|mutual funds?|sip|crypto|bitcoin|fixed deposit|credit card|loan|insurance polic(y|ies))\b/i, "financial product advice"],
  [/\bspend (more|extra)\b/i, "tells the user to spend more"],
];

// ₹12,500 · Rs 500 · Rs.500 · INR 500
const AMOUNT = /(?:₹|\brs\.?|\binr)\s?(\d[\d,]*(?:\.\d+)?)/gi;
const amountsIn = (text: string) => [...text.matchAll(AMOUNT)].map((m) => Number(m[1].replace(/,/g, "")));

// Every number in the facts (rupees, weekly figures, levers…) = what the AI is allowed to cite
function collectNumbers(v: unknown, out: number[] = []): number[] {
  if (typeof v === "number" && v >= 1) out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => collectNumbers(x, out));
  else if (v && typeof v === "object") Object.values(v).forEach((x) => collectNumbers(x, out));
  return out;
}

export function filterInsight(insight: Insight, facts: Facts) {
  const known = collectNumbers(facts);
  // allow light rounding: ±₹50 or ±3%
  const grounded = (n: number) => known.some((k) => Math.abs(k - n) <= Math.max(50, k * 0.03));
  const rejected: Rejected[] = [];

  const problem = (text: string, isTip: boolean): string | null => {
    for (const [re, reason] of BANNED) if (re.test(text)) return reason;
    for (const n of amountsIn(text)) {
      if (!grounded(n)) return `₹${n} is not a number from the facts`;
      if (isTip && n < facts.minTipAmount) return `₹${n} is too small to matter (minimum ₹${facts.minTipAmount})`;
    }
    return null;
  };

  const seenTips = new Set<string>();
  const tips = insight.tips.filter((t) => {
    const key = t.title.toLowerCase();
    if (seenTips.has(key)) return false;
    seenTips.add(key);
    const p = problem(`${t.title} ${t.detail}`, true);
    if (p) rejected.push({ title: t.title, reason: p });
    return !p;
  });

  const observations = insight.observations.filter((o) => {
    const p = problem(`${o.title} ${o.detail}`, false);
    if (p) rejected.push({ title: o.title, reason: p });
    return !p;
  });

  // Headline / summary / highlight: fall back to safe, computed text if they fail
  const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
  const headline = problem(insight.headline, false)
    ? `Your ${facts.period}${facts.isCurrentMonth ? " so far" : ""}`
    : insight.headline;
  const summary = problem(insight.summary, false) ? "" : insight.summary;
  const highlight = problem(`${insight.highlight.value} ${insight.highlight.detail}`, false)
    ? {
        label: facts.isCurrentMonth ? "Spent so far" : "Total spent",
        value: inr(facts.totals.expense),
        detail: `Across ${facts.totals.entries} entries in ${facts.period}.`,
      }
    : insight.highlight;

  return { insight: { headline, summary, highlight, observations, tips }, rejected };
}
