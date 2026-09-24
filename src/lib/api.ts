import { NextResponse } from "next/server";
import type { z } from "zod";

export const jsonError = (error: string, status = 400) =>
  NextResponse.json({ error }, { status });

// Parse + validate a JSON body.
//   const body = await readJson(req, Schema);
//   if (!body.ok) return body.res;
export async function readJson<S extends z.ZodType>(req: Request, schema: S) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return { ok: false as const, res: jsonError("Invalid JSON body") };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false as const, res: jsonError(parsed.error.issues[0].message) };
  }
  return { ok: true as const, data: parsed.data as z.output<S> };
}

// Postgres/PostgREST error → safe API error (never leak raw DB messages)
export function dbError(error: { code?: string; message: string }) {
  if (error.code === "23505") return jsonError("That already exists", 409); // unique violation
  if (error.code === "42501") return jsonError("Not allowed", 403);         // RLS / privilege
  console.error("[db]", error);
  return jsonError("Something went wrong", 500);
}
