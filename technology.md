# Technology Stack

Technologies and packages used in this project, and why each one is here.

## Overview

| Layer | Technology | Version | Purpose |
| --- | --- | --- | --- |
| Monorepo | npm workspaces | npm 11 | Single install, shared scripts, two apps under `apps/` |
| Language | TypeScript | 5.9 | Strict typing across frontend and backend |
| Frontend | Next.js (App Router) | 15.5 | React framework, routing, server components |
| UI styling | Tailwind CSS | 3.4 | Utility-first styling |
| Backend | Express | 4.21 | REST API, middleware pipeline |
| Database | PostgreSQL (Neon free tier) | 16-compatible | Managed serverless Postgres |
| Local DB fallback | Docker Compose + Postgres | 16-alpine | Optional local development database |
| ORM | Prisma + Prisma Client | 6.19 | Schema, migrations, typed queries, seeding |
| Validation | zod | 3.25 | Env vars, request bodies, agent tool arguments |
| Authentication | bcryptjs + jsonwebtoken (JWT in httpOnly cookie) | 3.0 / 9.0 | Password hashing and stateless sessions |
| LLM | Groq (free API key) | `openai/gpt-oss-120b` | Agent tool/function calling, behind a swappable interface |
| Linting | ESLint 9 + typescript-eslint | 9 / 8 | Static analysis for both apps |
| Runtime | Node.js | 24 (requires >= 20.9) | Runs API and Next.js |
| Groq SDK | `openai` | 6.9 | OpenAI-compatible client pointed at Groq's tool-calling API |
| Tool schemas | `zod-to-json-schema` | 3.24 | Converts zod tool arguments into JSON Schema for the LLM |
| Frontend auth | Next.js middleware | 15.5 | Redirects unauthenticated visitors to `/login` |
| Testing (planned) | Vitest | — | Leads service and agent tool tests with mocked LLM (phase 9) |

## Backend packages (`apps/api`)

| Package | Role |
| --- | --- |
| `@prisma/client`, `prisma` | Database access, migrations, seed script |
| `express`, `cookie-parser`, `cors`, `helmet` | HTTP server, cookies, CORS, security headers |
| `zod` | Runtime validation and typed env parsing |
| `bcryptjs` | Password hashing |
| `jsonwebtoken` | Signed JWTs for auth cookies |
| `express-rate-limit` | Rate limiting (phase 9) |
| `dotenv` | Loads `apps/api/.env` |
| `tsx` | Dev runner and seed runner for TypeScript |
| `typescript`, `@types/*` | Typechecking and Node/Express typings |

## Frontend packages (`apps/web`)

| Package | Role |
| --- | --- |
| `next`, `react`, `react-dom` | App Router UI and React runtime |
| `tailwindcss`, `postcss`, `autoprefixer` | Styling pipeline |
| `typescript`, `@types/*` | Typechecking |

## External services

- **Neon PostgreSQL** — primary database. Connection string is stored only in `apps/api/.env` as `DATABASE_URL`.
- **Groq** — LLM provider for the assistant. Key is stored only in `apps/api/.env` as `GROQ_API_KEY`; it is never sent to the browser. Groq exposes an OpenAI-compatible chat-completions API, so the provider implementation will use tool/function calling through that interface.

## Configuration files

- `tsconfig.base.json` — shared strict TypeScript options.
- `apps/api/tsconfig.json` — NodeNext config for the API.
- `apps/web/tsconfig.json` — bundler config with the `@/*` path alias.
- `eslint.config.mjs` — shared flat ESLint config.
- `tailwind.config.ts`, `postcss.config.mjs` — Tailwind setup.
- `docker-compose.yml` — optional local Postgres.
- `.env` (local, gitignored) — real keys: `DATABASE_URL`, `JWT_SECRET`, `GROQ_API_KEY`, `GROQ_MODEL`, `PORT`, `WEB_ORIGIN`, `COOKIE_SECURE`.
- `apps/web/.env.local` (local, gitignored) — `NEXT_PUBLIC_API_URL`.
- `apps/api/.env.example` — sanitized template only, safe to commit; no real keys.

## Design constraints tied to the stack

- Routes → controllers → services → repositories; Prisma is only imported in the repository/db layer.
- Agent tools call `leads.service` functions, never Prisma directly.
- All environment variables are parsed by a zod schema at API startup; the frontend only receives `NEXT_PUBLIC_*` values.
- All errors are normalized by a central Express error handler into `{ error: { code, message, details? } }`.
