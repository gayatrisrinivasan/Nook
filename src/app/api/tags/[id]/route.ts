import { NextResponse } from "next/server";
import { getApiUser } from "@/lib/auth";
import { readJson, dbError, jsonError } from "@/lib/api";
import { IdSchema, UpdateTagSchema } from "@/lib/schemas";

type Ctx = { params: Promise<{ id: string }> };

// PATCH /api/tags/:id  { name?, color?, emoji? }  → { tag }
export async function PATCH(req: Request, { params }: Ctx) {
  const auth = await getApiUser();
  if (!auth.ok) return auth.res;
  const { supabase, userId } = auth;

  const id = IdSchema.safeParse((await params).id);
  if (!id.success) return jsonError("Invalid id");

  const body = await readJson(req, UpdateTagSchema);
  if (!body.ok) return body.res;

  const { data, error } = await supabase
    .from("tags")
    .update(body.data)
    .eq("id", id.data)
    .eq("user_id", userId)
    .select("id, name, kind, color, emoji, is_salary")
    .maybeSingle();

  if (error?.code === "23505") return jsonError("You already have a tag with that name", 409);
  if (error) return dbError(error);
  if (!data) return jsonError("Tag not found", 404);

  return NextResponse.json({ tag: data });
}

// DELETE /api/tags/:id  → 204. Transactions using it become untagged (FK: on delete set null).
export async function DELETE(_req: Request, { params }: Ctx) {
  const auth = await getApiUser();
  if (!auth.ok) return auth.res;
  const { supabase, userId } = auth;

  const id = IdSchema.safeParse((await params).id);
  if (!id.success) return jsonError("Invalid id");

  const { data: tag, error: findError } = await supabase
    .from("tags")
    .select("is_salary")
    .eq("id", id.data)
    .eq("user_id", userId)
    .maybeSingle();

  if (findError) return dbError(findError);
  if (!tag) return jsonError("Tag not found", 404);
  if (tag.is_salary) {
    return jsonError("The Salary tag powers payday reminders and can't be deleted", 422);
  }

  const { error } = await supabase.from("tags").delete().eq("id", id.data).eq("user_id", userId);
  if (error) return dbError(error);

  return new NextResponse(null, { status: 204 });
}
