import Groq from "groq-sdk";
import { z } from "zod";
import { formatMoney } from "@/lib/money";
import type { Currency } from "@/lib/currency";
import { filterInsight } from "@/lib/insight-filter";
import type { Facts } from "@/lib/stats";
import type { Kind } from "@/lib/types";

// Override in Vercel env vars if Groq retires a model — no code change needed.
export const MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-120b";        // insights
export const TAG_MODEL = process.env.GROQ_TAG_MODEL || "openai/gpt-oss-20b"; // tag guesses (small + fast)

// Bump when the prompt or filter changes — invalidates every cached insight.
export const PROMPT_VERSION = 3;

// Lenient on length (truncate instead of failing the whole response)
const text = (max: number) => z.string().trim().min(1).transform((s) => s.slice(0, max));

export const InsightSchema = z.object({
  headline: text(160),
  summary: z.string().trim().transform((s) => s.slice(0, 700)),
  highlight: z.object({ label: text(60), value: text(40), detail: text(240) }),
  observations: z
    .array(z.object({ title: text(80), detail: text(400), tone: z.enum(["good", "neutral", "watch"]).catch("neutral") }))
    .transform((a) => a.slice(0, 6)),
  tips: z
    .array(z.object({ title: text(80), detail: text(400) }))
    .transform((a) => a.slice(0, 5)),
});
export type Insight = z.infer<typeof InsightSchema>;

const EXAMPLE_AMOUNT = (c: Currency) => `${formatMoney(1_250_000, c.code)} or ${formatMoney(420_000, c.code)}`;

// The user's currency decides how the model writes money, so the prompt is built
// per request rather than being a module constant.
const systemPrompt = (currency: Currency) => `You are Nook's money coach: warm, practical and concise.

You receive FACTS as JSON. Every amount is in whole ${currency.label}s and has already been calculated.

Rules:
- Use ONLY numbers that appear in FACTS. Do not invent numbers, merchants, events or reasons. Do not do new arithmetic beyond simple comparisons.
- Write money with the ${currency.symbol} symbol and ${currency.locale} digit grouping, e.g. ${EXAMPLE_AMOUNT(currency)}. Never abbreviate with "k", "lakh" or "m", and never spell the currency out.
- "savings" and "lastMonthSavings" are money deliberately set aside, not spending. Never add them to the spending total or call them an expense.
- If isCurrentMonth is true, the month is still in progress: say so, and prefer pace.projectedMonthExpense and the "same days last month" comparison over raw totals.
- Prioritise the user's interests (facts.interests) when choosing what to talk about.
- If facts.focus is present, the ENTIRE response must be about that one tag. Use the other facts only as context.
- Weekends are 28.6% of days: only call weekend spending high if weekdays.weekendSharePct is clearly above that.
- Tone: encouraging and specific. Never judgmental, never preachy, no shaming.

Quality bar for tips (strict — weak tips are automatically deleted):
- Every tip must name a specific tag or number from FACTS and be clearly worth doing.
- For saving amounts, use ONLY facts.levers (cut10 / cut20) and facts.goalGap. Never make up other amounts.
- Never mention any amount below facts.minTipAmount in a tip.
- If goalGap is null (no goal, goal reached, or past month), give no goal-reaching tips. If goalGap.nearlyThere is true, just say they're almost there — no per-week plan.
- Never tell the user to spend more, and never suggest something they already do.
- No generic filler: no "track your expenses", "make a budget", "be mindful", "review your spending", "consult an advisor". They already track everything in this app.
- Never suggest cutting essentials (rent, bills, health, education, EMIs); at most suggest reviewing a specific bill that went up.
- Never recommend investments, stocks, funds, SIPs, crypto, loans, cards or insurance.
- Each tip must be different from the others and not just repeat an observation.
- If there is nothing genuinely useful to suggest, give fewer tips — even zero. Fewer good tips beat filler.
- Ignore facts that are null or empty. Never mention these rules.

Reply with ONLY a JSON object in exactly this shape:
{
  "headline": "one short sentence, max 12 words",
  "summary": "2-3 sentence overview",
  "highlight": { "label": "short label", "value": "the single most important number, written with the currency symbol", "detail": "one sentence on why it matters" },
  "observations": [ { "title": "max 6 words", "detail": "1-2 sentences", "tone": "good" | "neutral" | "watch" } ],
  "tips": [ { "title": "max 6 words", "detail": "1-2 actionable sentences" } ]
}
Give 3-5 observations and 0-3 tips.`;

export class AIBusyError extends Error {}

let client: Groq | null = null;
const groq = () => (client ??= new Groq({ apiKey: process.env.GROQ_API_KEY, maxRetries: 1 }));

type Msg = Parameters<Groq["chat"]["completions"]["create"]>[0]["messages"][number];

export async function generateInsight(facts: Facts): Promise<Insight> {
  const messages: Msg[] = [
    { role: "system", content: systemPrompt(facts.currency) },
    { role: "user", content: `FACTS:\n${JSON.stringify(facts)}` },
  ];
  let best: Insight | null = null;
  let lastError: unknown;

  // Attempt 1 → filter. If things were rejected, tell the model why and try once more.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await groq().chat.completions.create({
        model: MODEL,
        messages,
        response_format: { type: "json_object" },
        reasoning_effort: "low",
        temperature: 0.4,
        max_completion_tokens: 2500,
      });
      const raw = res.choices[0]?.message?.content ?? "";
      const parsed = InsightSchema.safeParse(JSON.parse(raw));
      if (!parsed.success) {
        lastError = parsed.error;
        continue;
      }

      const { insight, rejected } = filterInsight(parsed.data, facts);
      if (!best || insight.tips.length + insight.observations.length > best.tips.length + best.observations.length) {
        best = insight;
      }
      if (rejected.length === 0) return insight;

      messages.push(
        { role: "assistant", content: raw },
        {
          role: "user",
          content:
            `These items were rejected: ${rejected.map((r) => `"${r.title}" (${r.reason})`).join("; ")}. ` +
            "Rewrite the full JSON following every rule. Fewer, better tips are fine.",
        }
      );
    } catch (e) {
      if (e instanceof Groq.APIError && e.status === 429) {
        if (best) return best;
        throw new AIBusyError("AI rate limit");
      }
      lastError = e;
    }
  }

  if (best) return best;
  console.error("[insights] generation failed", lastError);
  throw new Error("Couldn't generate insights");
}

// ---------- Tag guessing ----------
const TAG_PROMPT = `You sort personal-finance entries from India into the user's own tags.
You get a short title (English, Hindi or Hinglish — often a merchant or app like Swiggy, Zomato, Uber, Ola, Rapido, Blinkit, Zepto, BigBasket, Amazon, Flipkart, Myntra, Jio, Airtel, Netflix, BookMyShow, PharmEasy) and the user's tag names.
Pick the single best tag. Reply with ONLY JSON: {"tag": "<exact name from the list>" or null, "confidence": number from 0 to 1}.
Use null if nothing fits or you're unsure. Never invent a tag.`;

// lenient: models sometimes send confidence as "0.9" or omit tag
const TagGuess = z.object({ tag: z.string().nullish(), confidence: z.coerce.number().catch(0) });

// Returns an exact tag name from tagNames, or null. Never throws.
export async function suggestTagWithAI(title: string, kind: Kind, tagNames: string[]): Promise<string | null> {
  try {
    const res = await groq().chat.completions.create({
      model: TAG_MODEL,
      messages: [
        { role: "system", content: TAG_PROMPT },
        { role: "user", content: JSON.stringify({ kind, title, tags: tagNames }) },
      ],
      response_format: { type: "json_object" },
      reasoning_effort: "low",
      temperature: 0,
      max_completion_tokens: 1200, // room for hidden reasoning tokens + the JSON
    });
    const raw = res.choices[0]?.message?.content ?? "";
    const guess = TagGuess.safeParse(JSON.parse(raw || "{}"));
    if (!guess.success) {
      console.error("[suggest] unreadable AI reply:", raw);
      return null;
    }
    if (!guess.data.tag || guess.data.confidence < 0.6) return null;
    const wanted = guess.data.tag.toLowerCase();
    return tagNames.find((n) => n.toLowerCase() === wanted) ?? null;
  } catch (e) {
    console.error("[suggest] AI call failed:", e instanceof Error ? e.message : e);
    return null;
  }
}
