import { NextResponse } from "next/server";
import { getApiUser } from "@/lib/auth";
import { dbError, readJson } from "@/lib/api";
import { SuggestTagSchema } from "@/lib/schemas";
import { suggestTagWithAI } from "@/lib/groq";
import { keywordTag } from "@/lib/tag-keywords";

export const maxDuration = 15;

const NONE = { tag_id: null, source: null };

// POST /api/tags/suggest { title, kind } → { tag_id, source: "memory" | "keyword" | "ai" | null }
// 1) Nook's memory of titles you've saved   (instant, private)
// 2) built-in keywords (Swiggy → Food…)     (instant, private)
// 3) only if both miss: a small, fast AI model
export async function POST(req: Request) {
  const auth = await getApiUser();
  if (!auth.ok) return auth.res;
  const { supabase, userId } = auth;

  const body = await readJson(req, SuggestTagSchema);
  if (!body.ok) return body.res;
  const { title, kind } = body.data;

  const { data: remembered, error } = await supabase.rpc("suggest_tag_from_memory", {
    p_title: title,
    p_kind: kind,
  });
  if (error) {
    console.error("[suggest] memory lookup failed — did step11.sql run?", error);
    return dbError(error);
  }
  if (remembered) return NextResponse.json({ tag_id: remembered, source: "memory" });

  const { data: tags, error: tagsError } = await supabase
    .from("tags")
    .select("id, name")
    .eq("user_id", userId)
    .eq("kind", kind);
  if (tagsError) return dbError(tagsError);
  if (!tags?.length) return NextResponse.json(NONE);

  const byKeyword = keywordTag(title, tags);
  if (byKeyword) return NextResponse.json({ tag_id: byKeyword, source: "keyword" });

  if (title.length < 3) return NextResponse.json(NONE);

  const name = await suggestTagWithAI(title, kind, tags.map((t) => t.name));
  const match = tags.find((t) => t.name === name);
  return NextResponse.json(match ? { tag_id: match.id, source: "ai" } : NONE);
}
