import { NextResponse } from "next/server";
import { getApiUser } from "@/lib/auth";
import { dbError, readJson } from "@/lib/api";
import { SuggestTagSchema } from "@/lib/schemas";
import { suggestTagWithAI } from "@/lib/groq";

export const maxDuration = 15;

const NONE = { tag_id: null, source: null };

// POST /api/tags/suggest { title, kind } → { tag_id, source: "memory" | "ai" | null }
// 1) Nook's own memory of titles you've saved (instant, free, private)
// 2) only if the title is new: ask a small, fast AI model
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
  if (error) return dbError(error);
  if (remembered) return NextResponse.json({ tag_id: remembered, source: "memory" });

  if (title.length < 3) return NextResponse.json(NONE);

  const { data: tags } = await supabase
    .from("tags")
    .select("id, name")
    .eq("user_id", userId)
    .eq("kind", kind);
  if (!tags?.length) return NextResponse.json(NONE);

  const name = await suggestTagWithAI(title, kind, tags.map((t) => t.name));
  const match = tags.find((t) => t.name === name);
  return NextResponse.json(match ? { tag_id: match.id, source: "ai" } : NONE);
}
