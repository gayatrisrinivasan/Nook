# Nook

Personal finance tracker: log income/expenses, tag them, see monthly summaries and AI-generated spending insights, and export a PDF statement.

## Stack

- Next.js 16 (App Router), React 19
- Supabase (Postgres + auth) — schema in [`supabase/schema.sql`](./supabase/schema.sql)
- Groq for AI insights ([`src/lib/groq.ts`](./src/lib/groq.ts))
- `@react-pdf/renderer` for statement export ([`src/lib/pdf/statement.tsx`](./src/lib/pdf/statement.tsx))

## Getting started

1. Copy `.env.example` to `.env.local` and fill in your Supabase project URL/key and Groq API key.
2. Run the SQL in [`supabase/schema.sql`](./supabase/schema.sql) once in the Supabase SQL editor to create tables, RLS policies, and the `month_summary` RPC.
3. Install deps and start the dev server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Project layout

- `src/app/(auth)` — login/signup
- `src/app/(app)` — authenticated pages: dashboard, add transaction, tags, insights, settings
- `src/app/api` — route handlers (transactions, tags, summary, insights, salary prompt, PDF export)
- `src/lib` — Supabase clients, schemas, and business logic shared by pages and routes
- `src/proxy.ts` — Next 16 middleware (session refresh + route protection)
