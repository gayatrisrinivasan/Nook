import { NextResponse } from "next/server";
import { getApiUser } from "@/lib/auth";
import { readJson, dbError, jsonError } from "@/lib/api";
import { CreateTagSchema, KindSchema } from "@/lib/schemas";

const MAX_TAGS = 50;
const COLUMNS = "id, name, kind, color, emoji, is_salary, is_savings";

// GET /api/tags?kind=income|expense  → { tags: Tag[] } (with usage counts)
export async function GET(req: Request) {
  const auth = await getApiUser();
  if (!auth.ok) return auth.res;
  const { supabase, userId } = auth;

  let query = supabase
    .from("tags")
    .select(`${COLUMNS}, transactions(count)`)
    .eq("user_id", userId)
    .order("kind")
    .order("name");

  const kindParam = new URL(req.url).searchParams.get("kind");
  if (kindParam) {
    const kind = KindSchema.safeParse(kindParam);
    if (!kind.success) return jsonError("kind must be 'income' or 'expense'");
    query = query.eq("kind", kind.data);
  }

  const { data, error } = await query;
  if (error) return dbError(error);

  const tags = data.map(({ transactions, ...tag }) => ({
    ...tag,
    usage: transactions?.[0]?.count ?? 0,
  }));
  return NextResponse.json({ tags });
}

// POST /api/tags  { name, kind, color?, emoji? }  → 201 { tag }
export async function POST(req: Request) {
  const auth = await getApiUser();
  if (!auth.ok) return auth.res;
  const { supabase, userId } = auth;

  const body = await readJson(req, CreateTagSchema);
  if (!body.ok) return body.res;

  const { count } = await supabase
    .from("tags")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);
  if ((count ?? 0) >= MAX_TAGS) return jsonError(`You can have up to ${MAX_TAGS} tags`, 422);

  const { data, error } = await supabase
    .from("tags")
    .insert({ ...body.data, user_id: userId })
    .select(COLUMNS)
    .single();

  if (error?.code === "23505") return jsonError(`You already have a ${body.data.kind} tag with that name`, 409);
  if (error) return dbError(error);

  return NextResponse.json({ tag: { ...data, usage: 0 } }, { status: 201 });
}
