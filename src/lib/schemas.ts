import { z } from "zod";
import { isRealDate } from "@/lib/dates";
import { containsEmoji, isSingleEmoji } from "@/lib/emoji";

// Shared request schemas. (Kept out of route.ts files — Next.js only
// allows HTTP-method exports there.)
// NOTE: the API speaks PAISE for all amounts, in and out.

export const KindSchema = z.enum(["income", "expense"]);
export const MethodSchema = z.enum(["bank", "cash"]);
export const IdSchema = z.string().uuid("Invalid id");

export const DateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD")
  .refine(isRealDate, "Invalid date");

export const MonthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "month must be YYYY-MM");

// ---------- Tags ----------
// Emoji live in the tag's own emoji field, so "🍔 Food" would render as "🍔 🍔 Food".
const tagName = z
  .string()
  .trim()
  .min(1, "Name is required")
  .max(40, "Max 40 characters")
  .refine((s) => !containsEmoji(s), "Use the emoji picker instead of putting emoji in the name");
const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Color must look like #1a2b3c");

// exactly one emoji (handles multi-codepoint ones like 🧑‍💻)
const emoji = z.string().trim().min(1, "Pick an emoji").max(16).refine(isSingleEmoji, "Use a single emoji");

export const CreateTagSchema = z.object({
  name: tagName,
  kind: KindSchema,
  color: hexColor.default("#888888"),
  emoji: emoji.default("🏷️"),
});

// Unknown keys (kind, is_salary, user_id…) are stripped
export const UpdateTagSchema = z
  .object({ name: tagName, color: hexColor, emoji })
  .partial()
  .refine((o) => Object.keys(o).length > 0, "Nothing to update");

// ---------- Transactions ----------
const Paise = z
  .number()
  .int("Amount must be whole paise")
  .positive("Amount must be more than ₹0")
  .max(100_000_000_000, "Amount too large"); // ₹100 crore

const Title = z.string().trim().max(80, "Keep it under 80 characters");

export const CreateTxSchema = z.object({
  kind: KindSchema,
  amount: Paise,
  tag_id: IdSchema.nullish().transform((v) => v ?? null),
  method: MethodSchema.default("bank"),
  title: Title.nullish().transform((v) => v || null),
  occurred_on: DateSchema,
});

export const UpdateTxSchema = z
  .object({
    kind: KindSchema,
    amount: Paise,
    tag_id: IdSchema.nullable(),
    method: MethodSchema,
    title: Title.nullable().transform((v) => v || null),
    occurred_on: DateSchema,
  })
  .partial()
  .refine((o) => Object.keys(o).length > 0, "Nothing to update");

export const ListTxQuery = z.object({
  month: MonthSchema.optional(),
  kind: KindSchema.optional(),
  tag: IdSchema.optional(),
  method: MethodSchema.optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

export const SuggestTagSchema = z.object({
  title: z.string().trim().min(2, "Title too short").max(80),
  kind: KindSchema,
});

// ---------- Insights ----------
export const InsightRequestSchema = z.object({
  month: MonthSchema,
  tag: IdSchema.optional(),
});
