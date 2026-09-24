import { z } from "zod";
import { isRealDate } from "@/lib/dates";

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
const tagName = z.string().trim().min(1, "Name is required").max(40, "Max 40 characters");
const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Color must look like #1a2b3c");

export const CreateTagSchema = z.object({
  name: tagName,
  kind: KindSchema,
  color: hexColor.default("#888888"),
});

// Unknown keys (kind, is_salary, user_id…) are stripped — only name/color can change
export const UpdateTagSchema = z
  .object({ name: tagName, color: hexColor })
  .partial()
  .refine((o) => o.name !== undefined || o.color !== undefined, "Nothing to update");

// ---------- Transactions ----------
const Paise = z
  .number()
  .int("Amount must be whole paise")
  .positive("Amount must be more than ₹0")
  .max(100_000_000_000, "Amount too large"); // ₹100 crore

const Note = z.string().trim().max(200, "Note can be up to 200 characters");

export const CreateTxSchema = z.object({
  kind: KindSchema,
  amount: Paise,
  tag_id: IdSchema.nullish().transform((v) => v ?? null),
  method: MethodSchema.default("bank"),
  note: Note.nullish().transform((v) => v || null),
  occurred_on: DateSchema,
});

export const UpdateTxSchema = z
  .object({
    kind: KindSchema,
    amount: Paise,
    tag_id: IdSchema.nullable(),
    method: MethodSchema,
    note: Note.nullable().transform((v) => v || null),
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

// ---------- Insights ----------
export const InsightRequestSchema = z.object({
  month: MonthSchema,
  tag: IdSchema.optional(),
});
