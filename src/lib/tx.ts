import type { SupabaseClient } from "@supabase/supabase-js";
import type { Kind } from "@/lib/types";

// Columns every transaction response returns (tag joined in)
export const TX_COLUMNS =
  "id, kind, amount, method, title, occurred_on, created_at, tag:tags(id, name, color, emoji)";

// Returns an error message if the tag doesn't exist / isn't yours / is the wrong kind.
// (RLS enforces this too — this just gives a friendly message.)
export async function checkTag(
  supabase: SupabaseClient,
  tagId: string | null,
  kind: Kind
): Promise<string | null> {
  if (!tagId) return null;
  const { data } = await supabase.from("tags").select("kind, name").eq("id", tagId).maybeSingle();
  if (!data) return "Tag not found";
  if (data.kind !== kind) return `"${data.name}" is an ${data.kind} tag, not ${kind}`;
  return null;
}

// Remember "title → tag" so the same title picks the same tag instantly next time.
// Never fails the save — memory is a nice-to-have.
export async function rememberTitle(
  supabase: SupabaseClient,
  title: string | null,
  kind: Kind,
  tagId: string | null
) {
  if (!title || !tagId) return;
  const { error } = await supabase.rpc("remember_title", { p_title: title, p_kind: kind, p_tag: tagId });
  if (error) console.error("[remember_title]", error);
}
