import { NextResponse } from "next/server";
import { getApiUser } from "@/lib/auth";
import { dbError, jsonError, readJson } from "@/lib/api";
import { InsightRequestSchema } from "@/lib/schemas";
import { currentMonth } from "@/lib/dates";
import { loadInsightState, onCooldown } from "@/lib/insights";
import { AIBusyError, generateInsight } from "@/lib/groq";

export const maxDuration = 60; // seconds — AI calls can take a few

// GET /api/insights?month=YYYY-MM&tag=ID
// → { facts, insight | null, generatedAt, stale, enoughData }   (never calls the AI)
export async function GET(req: Request) {
  const auth = await getApiUser();
  if (!auth.ok) return auth.res;

  const sp = new URL(req.url).searchParams;
  const q = InsightRequestSchema.safeParse({
    month: sp.get("month") || currentMonth(),
    tag: sp.get("tag") || undefined,
  });
  if (!q.success) return jsonError(q.error.issues[0].message);

  try {
    const s = await loadInsightState(auth.supabase, auth.userId, q.data.month, q.data.tag ?? null);
    if (!s) return jsonError("Tag not found", 404);
    return NextResponse.json({
      facts: s.facts,
      insight: s.row?.content ?? null,
      generatedAt: s.row?.created_at ?? null,
      stale: s.stale,
      enoughData: s.enoughData,
    });
  } catch (e) {
    return dbError(e as { code?: string; message: string });
  }
}

// POST /api/insights { month, tag? }
// → { insight, generatedAt, cached }   Calls the AI only if the data changed.
export async function POST(req: Request) {
  const auth = await getApiUser();
  if (!auth.ok) return auth.res;
  const { supabase, userId } = auth;

  const body = await readJson(req, InsightRequestSchema);
  if (!body.ok) return body.res;
  const { month, tag } = body.data;

  try {
    const s = await loadInsightState(supabase, userId, month, tag ?? null);
    if (!s) return jsonError("Tag not found", 404);
    if (!s.enoughData) return jsonError("Add a few more entries first, then check back.", 422);

    // Nothing changed → serve the cache (no AI call)
    if (!s.stale && s.row) {
      return NextResponse.json({ insight: s.row.content, generatedAt: s.row.created_at, cached: true });
    }

    if (await onCooldown(supabase, userId)) {
      return jsonError("Give it a few seconds before refreshing again.", 429);
    }

    const insight = await generateInsight(s.facts);
    const generatedAt = new Date().toISOString();

    const { error } = await supabase.from("insights").upsert(
      { user_id: userId, period: month, scope: s.scope, content: insight, data_hash: s.hash, created_at: generatedAt },
      { onConflict: "user_id,period,scope" }
    );
    if (error) return dbError(error);

    return NextResponse.json({ insight, generatedAt, cached: false });
  } catch (e) {
    if (e instanceof AIBusyError) {
      return jsonError("The AI is busy right now (free tier limit). Try again in a minute.", 503);
    }
    if (e instanceof Error && e.message === "Couldn't generate insights") {
      return jsonError("The AI returned something unreadable. Try again.", 502);
    }
    return dbError(e as { code?: string; message: string });
  }
}
