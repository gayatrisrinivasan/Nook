import { NextResponse } from "next/server";
import { getApiUser } from "@/lib/auth";
import { readJson, dbError, jsonError } from "@/lib/api";
import { IdSchema, UpdateTxSchema } from "@/lib/schemas";
import { TX_COLUMNS, checkTag, rememberTitle } from "@/lib/tx";
import type { Transaction } from "@/lib/types";

type Ctx = { params: Promise<{ id: string }> };

async function parseId(params: Ctx["params"]) {
  const id = IdSchema.safeParse((await params).id);
  return id.success ? id.data : null;
}

// GET /api/transactions/:id → { transaction }
export async function GET(_req: Request, { params }: Ctx) {
  const auth = await getApiUser();
  if (!auth.ok) return auth.res;
  const id = await parseId(params);
  if (!id) return jsonError("Invalid id");

  const { data, error } = await auth.supabase
    .from("transactions")
    .select(TX_COLUMNS)
    .eq("id", id)
    .eq("user_id", auth.userId)
    .maybeSingle();

  if (error) return dbError(error);
  if (!data) return jsonError("Transaction not found", 404);
  return NextResponse.json({ transaction: data });
}

// PATCH /api/transactions/:id { any of: kind, amount, tag_id, method, title, occurred_on }
// → { transaction }
export async function PATCH(req: Request, { params }: Ctx) {
  const auth = await getApiUser();
  if (!auth.ok) return auth.res;
  const { supabase, userId } = auth;
  const id = await parseId(params);
  if (!id) return jsonError("Invalid id");

  const body = await readJson(req, UpdateTxSchema);
  if (!body.ok) return body.res;

  const { data: existing, error: findError } = await supabase
    .from("transactions")
    .select("kind, tag_id")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (findError) return dbError(findError);
  if (!existing) return jsonError("Transaction not found", 404);

  // Validate the FINAL kind/tag combo (either may be changing)
  const kind = body.data.kind ?? existing.kind;
  const tagId = body.data.tag_id !== undefined ? body.data.tag_id : existing.tag_id;
  const tagError = await checkTag(supabase, tagId, kind);
  if (tagError) return jsonError(tagError, 422);

  const { data, error } = await supabase
    .from("transactions")
    .update(body.data)
    .eq("id", id)
    .eq("user_id", userId)
    .select(TX_COLUMNS)
    .single();

  if (error) return dbError(error);
  // Postgrest can't infer to-one cardinality for the tag join without generated DB types.
  const tx = data as unknown as Transaction;
  await rememberTitle(supabase, tx.title, tx.kind, tx.tag?.id ?? null);
  return NextResponse.json({ transaction: tx });
}

// DELETE /api/transactions/:id → 204
export async function DELETE(_req: Request, { params }: Ctx) {
  const auth = await getApiUser();
  if (!auth.ok) return auth.res;
  const id = await parseId(params);
  if (!id) return jsonError("Invalid id");

  const { error, count } = await auth.supabase
    .from("transactions")
    .delete({ count: "exact" })
    .eq("id", id)
    .eq("user_id", auth.userId);

  if (error) return dbError(error);
  if (!count) return jsonError("Transaction not found", 404);
  return new NextResponse(null, { status: 204 });
}
