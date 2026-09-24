import { NextResponse } from "next/server";
import { getApiUser } from "@/lib/auth";
import { readJson, dbError, jsonError } from "@/lib/api";
import { CreateTxSchema, ListTxQuery } from "@/lib/schemas";
import { monthRange } from "@/lib/dates";
import { TX_COLUMNS, checkTag, rememberTitle } from "@/lib/tx";
import type { Transaction } from "@/lib/types";

// GET /api/transactions?month=YYYY-MM&kind=&tag=&method=&limit=50&offset=0
// → { transactions, hasMore, nextOffset }   (newest first)
export async function GET(req: Request) {
  const auth = await getApiUser();
  if (!auth.ok) return auth.res;
  const { supabase, userId } = auth;

  const raw = Object.fromEntries(
    [...new URL(req.url).searchParams].filter(([, v]) => v !== "")
  );
  const q = ListTxQuery.safeParse(raw);
  if (!q.success) return jsonError(q.error.issues[0].message);
  const { month, kind, tag, method, limit, offset } = q.data;

  let query = supabase.from("transactions").select(TX_COLUMNS).eq("user_id", userId);
  if (month) {
    const { start, end } = monthRange(month);
    query = query.gte("occurred_on", start).lt("occurred_on", end);
  }
  if (kind) query = query.eq("kind", kind);
  if (tag) query = query.eq("tag_id", tag);
  if (method) query = query.eq("method", method);

  // Fetch one extra row to know if there's another page
  const { data, error } = await query
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false })
    .range(offset, offset + limit);

  if (error) return dbError(error);

  const hasMore = data.length > limit;
  return NextResponse.json({
    transactions: data.slice(0, limit),
    hasMore,
    nextOffset: hasMore ? offset + limit : null,
  });
}

// POST /api/transactions { kind, amount (paise), tag_id?, method?, title?, occurred_on }
// → 201 { transaction }
export async function POST(req: Request) {
  const auth = await getApiUser();
  if (!auth.ok) return auth.res;
  const { supabase, userId } = auth;

  const body = await readJson(req, CreateTxSchema);
  if (!body.ok) return body.res;

  const tagError = await checkTag(supabase, body.data.tag_id, body.data.kind);
  if (tagError) return jsonError(tagError, 422);

  const { data, error } = await supabase
    .from("transactions")
    .insert({ ...body.data, user_id: userId })
    .select(TX_COLUMNS)
    .single();

  if (error) return dbError(error);
  // Postgrest can't infer to-one cardinality for the tag join without generated DB types.
  const tx = data as unknown as Transaction;
  await rememberTitle(supabase, tx.title, tx.kind, tx.tag?.id ?? null);
  return NextResponse.json({ transaction: tx }, { status: 201 });
}
