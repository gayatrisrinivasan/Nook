import type { Transaction } from "@/lib/types";

/**
 * "uber" → "Uber". Only the first character changes, so entries typed as "UPI
 * refund" or "Swiggy dinner" keep the casing the user chose for the rest.
 */
export const capitalize = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/**
 * What a transaction is called on screen. Titles are optional, so it falls back to
 * the tag. Casing is fixed here rather than on save: the stored title stays exactly
 * as typed, and entries added before this existed read correctly too.
 */
export const txTitle = (t: Pick<Transaction, "title" | "tag">) =>
  capitalize(t.title?.trim() || t.tag?.name || "Untitled");
