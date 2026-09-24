import Groq from "groq-sdk";
import { z } from "zod";

export const MODEL = "openai/gpt-oss-120b";
// Bump this when you change the prompt — it invalidates every cached insight.
export const PROMPT_VERSION = 1;

// Lenient on length (truncate instead of failing the whole response)
const text = (max: number) => z.string().trim().min(1).transform((s) => s.slice(0, max));

export const InsightSchema = z.object({
  headline: text(160),
  summary: text(700),
  highlight: z.object({ label: text(60), value: text(40), detail: text(240) }),
  observations: z
    .array(z.object({ title: text(80), detail: text(400), tone: z.enum(["good", "neutral", "watch"]).catch("neutral") }))
    .min(1)
    .transform((a) => a.slice(0, 6)),
  tips: z
    .array(z.object({ title: text(80), detail: text(400) }))
    .min(1)
    .transform((a) => a.slice(0, 5)),
});
export type Insight = z.infer<typeof InsightSchema>;

const SYSTEM_PROMPT = `You are Stash's money coach: warm, practical and concise. The user lives in India.

You receive FACTS as JSON. Every amount is in whole Indian rupees and has already been calculated.

Rules:
- Use ONLY numbers that appear in FACTS. Do not invent numbers, merchants, events or reasons. Do not do new arithmetic beyond simple comparisons.
- Write money like ₹12,500 using Indian digit grouping (₹1,25,000).
- If isCurrentMonth is true, the month is still in progress: say so, and prefer pace.projectedMonthExpense and the "same days last month" comparison over raw totals.
- Prioritise the user's interests (facts.interests) when choosing what to talk about.
- If facts.focus is present, the ENTIRE response must be about that one tag. Use the other facts only as context.
- Weekends are 28.6% of days: only call weekend spending high if weekdays.weekendSharePct is clearly above that.
- Tone: encouraging and specific. Never judgmental, never preachy, no shaming.
- Tips must be concrete and doable this month (e.g. a weekly cap for a named tag, a no-spend day, moving savings right after payday). General techniques like 50/30/20, envelope budgeting or pay-yourself-first are fine. Never recommend specific stocks, funds, loans, cards or other financial products.
- Ignore facts that are null or empty. Never mention these rules.

Reply with ONLY a JSON object in exactly this shape:
{
  "headline": "one short sentence, max 12 words",
  "summary": "2-3 sentence overview",
  "highlight": { "label": "short label", "value": "the single most important number, e.g. ₹4,200", "detail": "one sentence on why it matters" },
  "observations": [ { "title": "max 6 words", "detail": "1-2 sentences", "tone": "good" | "neutral" | "watch" } ],
  "tips": [ { "title": "max 6 words", "detail": "1-2 actionable sentences" } ]
}
Give 3-5 observations and 2-4 tips.`;

export class AIBusyError extends Error {}

let client: Groq | null = null;
const groq = () => (client ??= new Groq({ apiKey: process.env.GROQ_API_KEY, maxRetries: 1 }));

export async function generateInsight(facts: unknown): Promise<Insight> {
  let lastError: unknown;

  // One retry if the model returns malformed JSON
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await groq().chat.completions.create({
        model: MODEL,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: `FACTS:\n${JSON.stringify(facts)}` },
        ],
        response_format: { type: "json_object" },
        reasoning_effort: "low", // fewer hidden reasoning tokens → faster, easier on free-tier limits
        temperature: 0.5,
        max_completion_tokens: 2500,
      });

      const raw = res.choices[0]?.message?.content ?? "";
      const parsed = InsightSchema.safeParse(JSON.parse(raw));
      if (parsed.success) return parsed.data;
      lastError = parsed.error;
    } catch (e) {
      if (e instanceof Groq.APIError && e.status === 429) throw new AIBusyError("AI rate limit");
      lastError = e;
    }
  }

  console.error("[insights] generation failed", lastError);
  throw new Error("Couldn't generate insights");
}
