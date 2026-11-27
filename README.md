# Lead Agent

Full-stack lead management with an AI assistant that operates on leads through the same service layer as the REST API.

See [PLAN.md](./PLAN.md) for architecture and the phased build plan.

## Stack

- `apps/web` — Next.js 15 (App Router), TypeScript, Tailwind CSS
- `apps/api` — Express 4, TypeScript, Prisma 6, zod, JWT (httpOnly cookie)
- PostgreSQL via Neon (free tier); optional local Postgres in `docker-compose.yml`
- Groq (free API key) for agent tool calling, behind a swappable `LLMProvider` interface

## Setup

```bash
npm install
```

Create `apps/api/.env` locally (it is gitignored; see `technology.md` for the full variable list):

- `DATABASE_URL` — your Neon connection string (include `?sslmode=require`)
- `JWT_SECRET` — a long random string (`openssl rand -base64 32`)
- `GROQ_API_KEY` — your free key from https://console.groq.com/keys (needed from phase 6 onward)
- `GROQ_MODEL`, `PORT`, `WEB_ORIGIN`, `COOKIE_SECURE`

Create `apps/web/.env.local` with `NEXT_PUBLIC_API_URL="http://localhost:4000/api"`.

Never commit `.env`/`.env.local` files or paste keys into source code/chat. Only sanitized `.env.example` templates (no real keys) may be committed.

```bash
npm run db:generate
npm run db:migrate       # creates tables in Neon
npm run db:seed          # 1 admin, 1 agent, ~30 leads
npm run dev              # API :4000, web :3000
```

Seed login credentials are printed by the seed script and documented in `apps/api/prisma/seed.ts`.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Run both apps in watch mode |
| `npm run build` | Build both apps |
| `npm run typecheck` | TypeScript check for both apps |
| `npm run lint` | ESLint across the repo |
| `npm test` | Run the API unit tests (Vitest) |
| `npm run db:generate` | Generate Prisma client |
| `npm run db:migrate` | Apply migrations (dev) |
| `npm run db:seed` | Seed demo data |

## API endpoints (implemented so far)

| Area | Endpoints |
| --- | --- |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` |
| Leads | `GET /api/leads` (search, status, propertyType, location, budgetMin/Max, page, limit), `POST /api/leads`, `GET /api/leads/:id`, `PATCH /api/leads/:id`, `POST /api/leads/:id/notes`, `PATCH /api/leads/bulk-status`, `DELETE /api/leads/:id` (admin), `GET /api/leads/:id/activities` |
| Chat | `POST /api/chat` (`conversationId?`, `message`), `GET /api/conversations`, `GET /api/conversations/:id` |
| Health | `GET /health` |

Registration always creates an `AGENT` account — a client-supplied `role` is ignored. Login sets a JWT in an httpOnly cookie; every leads endpoint requires it. `AGENT`s only see and change leads assigned to them; `ADMIN`s can access all leads and delete them.

## Frontend

- `/login` — sign in (demo credentials shown on the page)
- `/leads` — searchable/filterable table, pagination, inline status dropdown, add/edit modal, admin-only delete confirmation
- `/leads/:id` — lead details and activity/audit trail
- `/assistant` — chat with conversation sidebar, typing indicator, and collapsible tool-call/result cards
- After an agent write, open leads tabs refresh automatically (BroadcastChannel)

`src/middleware.ts` redirects unauthenticated users to `/login`.

## Security and hardening

- Helmet security headers and restrictive CORS (configured origin, credentials allowed)
- Rate limits on `/api` (200/min), `/api/auth` (20/15 min) and `/api/chat` (12/min), returning `{ error: { code: "RATE_LIMITED", ... } }`
- Passwords hashed with bcrypt; JWT stored in an httpOnly cookie
- Agent identity and permissions always derived from the JWT, never from model output
- Secrets live only in gitignored `.env` files and are validated at startup

## Tests

`npm test` runs 22 Vitest unit tests covering:

- Leads service: RBAC scoping, filters/pagination, BigInt serialization, activity logging, delete permissions
- Agent tools: zod validation, structured errors, confirmation gates, `actor: agent` writes, Groq-compatible JSON Schema
- Agent loop: history/tool-result replay, 8-iteration cap, friendly LLM failure handling

## Deployed app

- **Frontend (Vercel):** https://ai-powered-lead-management.vercel.app
- **Backend (Render):** https://lead-agent-api-kdlq.onrender.com

Production configuration:

- Vercel: root directory `apps/web`, framework Next.js, `NEXT_PUBLIC_API_URL=https://lead-agent-api-kdlq.onrender.com/api`
- Render: root directory `apps/api`, build `npm install --include=dev && npm run build`, start `npm run start`, free plan
- Render env: `DATABASE_URL`, `JWT_SECRET`, `GROQ_API_KEY`, `GROQ_MODEL`, `WEB_ORIGIN=https://ai-powered-lead-management.vercel.app`, `NODE_ENV=production`, `COOKIE_SECURE=true`, `COOKIE_SAMESITE=none`

The Render free plan spins down after inactivity, so the first request after a pause can be slow.

## Status

All 9 phases are implemented. The app is feature-complete; future work could add more tools, richer UI polish, and integration tests.
