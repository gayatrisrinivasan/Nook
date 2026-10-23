# Nook

[![CI](https://github.com/gayatrisrinivasan/Nook/actions/workflows/ci.yml/badge.svg)](https://github.com/gayatrisrinivasan/Nook/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-black.svg)](./LICENSE)

**A calm, simple personal finance tracker.** Log what comes in and goes out, tag it, see every month at a glance, and get a plain-language AI read on what changed.

**Live demo:** _add your deployed URL here_

<!-- Add a screenshot: save it as docs/screenshot.png and uncomment the line below. -->
<!-- ![Nook dashboard](./docs/screenshot.png) -->

## Features

- **Quick logging** — add income or expenses with a title, amount, date and bank/cash method.
- **Smart emoji tags** — organise entries with your own tags; Nook suggests one from what you type ("Swiggy" → Food) using keyword rules, remembered titles and AI.
- **Monthly dashboard** — balance, income, spent and saved with sparkline trends and month-over-month change.
- **AI insights** — a short summary of your month from Groq, focused on the goals you picked at onboarding and cached until your numbers change.
- **Savings goal** — set a monthly target and track progress.
- **Salary reminders** — monthly, twice-monthly, weekly, fortnightly or custom schedules prompt you to log your pay.
- **Activity ledger** — every entry in one place, filterable and editable.
- **PDF statements** — export a clean monthly statement.
- **Multi-currency** — INR, USD, EUR, GBP and more, stored as exact integer minor units (no floating-point money).

## Tech stack

| Area      | Choice                                                                                         |
| --------- | ---------------------------------------------------------------------------------------------- |
| Framework | Next.js 16 (App Router, Server Actions), React 19, TypeScript                                  |
| Data/auth | Supabase (Postgres + Row Level Security + auth)                                                |
| AI        | Groq ([`src/lib/groq.ts`](./src/lib/groq.ts))                                                  |
| UI        | Tailwind CSS 4, custom design tokens, lucide icons, Recharts                                   |
| PDF       | `@react-pdf/renderer` ([`src/lib/pdf/statement.tsx`](./src/lib/pdf/statement.tsx))           |
| Quality   | ESLint, Prettier, Vitest, GitHub Actions CI                                                    |

## Getting started

Requires Node.js 22+.

1. Copy `.env.example` to `.env.local` and fill in your Supabase project URL and publishable key (Project Settings → API) and a Groq API key.
2. In the Supabase SQL editor, run these once, in order:
   1. [`supabase/schema.sql`](./supabase/schema.sql) — tables, RLS policies and the `month_summary` RPC
   2. [`supabase/step11.sql`](./supabase/step11.sql) — titles, tag emojis, title→tag memory
   3. [`supabase/step12.sql`](./supabase/step12.sql) — currency, salary schedules, Savings tag
3. Install and run:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command                | What it does                     |
| ---------------------- | -------------------------------- |
| `npm run dev`          | Start the dev server             |
| `npm run build`        | Production build                 |
| `npm run lint`         | ESLint                           |
| `npm run typecheck`    | TypeScript, no emit              |
| `npm test`             | Unit tests (Vitest)              |
| `npm run format`       | Format everything with Prettier  |
| `npm run format:check` | Check formatting without writing |

CI runs lint, typecheck, tests and a build on every push to `main` and every pull request.

## Project layout

- `src/app/page.tsx` — public landing page
- `src/app/(auth)` — login/signup
- `src/app/(app)` — authenticated pages: dashboard, activity, add transaction, tags, insights, settings
- `src/app/api` — route handlers (transactions, tags, summary, insights, salary prompt, PDF export)
- `src/lib` — Supabase clients, schemas and business logic shared by pages and routes (unit tests sit next to the code as `*.test.ts`)
- `src/proxy.ts` — Next 16 middleware (session refresh + route protection)

## License

[MIT](./LICENSE)
