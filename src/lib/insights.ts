import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { computeFacts } from "@/lib/stats";
import { PROMPT_VERSION } from "@/lib/groq";

export const MIN_ENTRIES = 3;       // need at least this many entries in the month
export const COOLDOWN_MS = 10_000;  // min gap between AI calls per user

// Computes facts, fingerprints them, and looks up the cached insight.
// stale = no cache yet, or the numbers changed since it was generated.
export async function loadInsightState(
  supabase: SupabaseClient,
  userId: string,
  month: string,
  tagId: string | null
) {
  const facts = await computeFacts(supabase, userId, month, tagId);
  if (!facts) return null; // tag not found

  const scope = tagId ?? "all";
  const hash = createHash("sha256")
    .update(JSON.stringify({ v: PROMPT_VERSION, facts }))
    .digest("hex");

  const { data: row, error } = await supabase
    .from("insights")
    .select("content, data_hash, created_at")
    .eq("user_id", userId)
    .eq("period", month)
    .eq("scope", scope)
    .maybeSingle();
  if (error) throw error;

  const enoughData = facts.focus ? facts.focus.entries6m >= 2 : facts.totals.entries >= MIN_ENTRIES;

  return { facts, scope, hash, row, stale: !row || row.data_hash !== hash, enoughData };
}

// True if this user generated any insight in the last COOLDOWN_MS
export async function onCooldown(supabase: SupabaseClient, userId: string) {
  const { data } = await supabase
    .from("insights")
    .select("created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return !!data && Date.now() - new Date(data.created_at).getTime() < COOLDOWN_MS;
}
