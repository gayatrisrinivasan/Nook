import { z } from "zod";

// Shared request schemas. (Kept out of route.ts files — Next.js only
// allows HTTP-method exports there.)

export const KindSchema = z.enum(["income", "expense"]);
export const IdSchema = z.string().uuid("Invalid id");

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
