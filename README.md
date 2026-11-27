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
| `npm run db:generate` | Generate Prisma client |
| `npm run db:migrate` | Apply migrations (dev) |
| `npm run db:seed` | Seed demo data |

## API endpoints (implemented so far)

| Area | Endpoints |
| --- | --- |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` |
| Health | `GET /health` |

Registration always creates an `AGENT` account — a client-supplied `role` is ignored. Login sets a JWT in an httpOnly cookie; `GET /api/auth/me` requires it.

## Status

Phases 1–3 (scaffold, database, auth + RBAC) are implemented. Later phases are built one at a time after review.
