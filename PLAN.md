# Lead Agent — Implementation Plan

Full-stack lead management app with an AI agent that can search and mutate leads through the same service layer the REST API uses.

## Project decisions (confirmed)

- **Frontend:** Next.js 15 (App Router), TypeScript, Tailwind CSS 3 — `apps/web`
- **Backend:** Express 4 + TypeScript — `apps/api`
- **Database:** PostgreSQL via **Neon** (free tier). `docker-compose.yml` is included as an optional local fallback.
- **ORM:** Prisma 6
- **Validation:** zod everywhere (env vars, API inputs, agent tool args)
- **Auth:** email + password (bcrypt), JWT in an httpOnly cookie; roles `ADMIN` and `AGENT`
- **LLM:** **Groq** (OpenAI-compatible tool calling) behind a swappable `LLMProvider` interface. Key lives only in `apps/api/.env` as `GROQ_API_KEY`; never exposed to the frontend or committed.
- **Package manager:** npm workspaces from the repo root.

## Non-negotiable rules

1. Strict layering: `routes -> controllers -> services -> repositories`. No route/controller/agent touches Prisma directly.
2. Agent tools call the **same leads.service functions** as REST endpoints. One source of truth for validation and RBAC; the agent can never do anything the user couldn't do from the dashboard.
3. All secrets validated at startup with zod. Frontend only sees `NEXT_PUBLIC_*` values.
4. Every error passes through one `errorHandler`, returning `{ error: { code, message, details? } }`.
5. Agent loop: max 8 iterations, persisted history (including tool results), zod-validated args, tool errors returned to the model as `{ ok: false, error }`, user identity from JWT only.
6. Every write (including agent writes) creates a `LeadActivity` record with the acting user. Agent writes are marked `actor: agent` in metadata.
7. Work one phase at a time. Each phase must run/typecheck before starting the next; wait for go-ahead.

## Repository structure

```
lead-agent/
├── apps/
│   ├── web/
│   │   └── src/
│   │       ├── app/
│   │       │   ├── (auth)/login/page.tsx
│   │       │   └── (dashboard)/
│   │       │       ├── leads/page.tsx
│   │       │       ├── leads/[id]/page.tsx
│   │       │       └── assistant/page.tsx
│   │       ├── components/
│   │       │   ├── leads/     # LeadTable, LeadForm, LeadFilters, StatusBadge
│   │       │   ├── chat/      # ChatWindow, MessageBubble, ToolCallCard
│   │       │   └── ui/
│   │       ├── lib/           # fetch wrapper, auth helpers
│   │       └── hooks/         # useLeads, useChat
│   └── api/
│       ├── prisma/            # schema.prisma, migrations, seed.ts
│       └── src/
│           ├── config/        # zod env validation, constants
│           ├── db/            # prisma client
│           ├── middleware/    # auth, rbac, validate, rateLimit, errorHandler
│           ├── modules/
│           │   ├── auth/      # routes, controller, service
│           │   ├── leads/     # routes, controller, service, repository, schema
│           │   └── chat/      # routes, controller (thin)
│           ├── agent/
│           │   ├── agent.ts   # agent loop
│           │   ├── prompt.ts  # system prompt
│           │   ├── llm/       # LLMProvider interface + Groq implementation
│           │   ├── tools/     # one file per tool + registry
│           │   └── memory.ts  # load/save conversation history
│           ├── utils/         # AppError, logger
│           └── server.ts
├── docker-compose.yml         # optional local Postgres
├── .env                       # local, gitignored (real keys)
└── README.md
```

## Database schema

- `User`: id, name, email (unique), passwordHash, role (`ADMIN` | `AGENT`), createdAt
- `Lead`: id, name, email, phone, source, propertyType (e.g. `"3 BHK"`), budget (BigInt, INR), location, status, notes, assignedToId, createdById, createdAt, updatedAt
- `LeadActivity`: id, leadId, userId, type (`STATUS_CHANGE` | `NOTE` | `EDIT`), metadata (JSON), createdAt
- `Conversation`: id, userId, title, createdAt
- `Message`: id, conversationId, role (`user` | `assistant` | `tool`), content, toolCalls (JSON), toolCallId, createdAt
- `LeadStatus`: `NEW, CONTACTED, FOLLOW_UP, SITE_VISIT, NEGOTIATION, WON, LOST`
- Indexes: status, budget, propertyType, assignedToId, plus a name index (upgradeable to trigram/full-text).

## REST API

| Area | Endpoints |
| --- | --- |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` |
| Leads | `GET /leads` (search, status, propertyType, budgetMin/Max, page, limit), `POST /leads`, `GET /leads/:id`, `PATCH /leads/:id`, `DELETE /leads/:id` (admin), `PATCH /leads/bulk-status` |
| Chat | `POST /chat` (`conversationId?`, `message`), `GET /conversations`, `GET /conversations/:id` |

## Agent design

Tools (zod schema + description + `execute(args, user)` calling the service layer):

- `search_leads(filters)`, `get_lead(id)`, `create_lead(data)`, `update_lead(id, fields)`, `update_lead_status(leadIds[], status)`, `add_note(leadId, note)`, `get_lead_stats()`
- Optional `delete_lead` with explicit confirmation + admin role.

Loop: load history -> append user message -> call LLM with system prompt/history/tools -> validate args -> check role -> execute -> structured result -> repeat (max 8) -> persist and return text.

Behaviour rules encoded in the system prompt: resolve context like "their" from prior tool results; ask for missing required fields; confirm before bulk changes above a threshold; answer only from tool results; state when zero results; report tool failures gracefully.

## Build phases

1. **Scaffold** — monorepo, TypeScript, lint, docker-compose (optional local Postgres), gitignored local `.env` files, zod env validation. *(in progress)*
2. **Database** — Prisma schema, migration, seed (~30 realistic leads, 1 admin, 1 agent). *(in progress)*
3. **Auth + RBAC** — register/login/me/logout, auth + role middleware.
4. **Leads module** — repository, service, controller, routes with filters/pagination, activity logging.
5. **Dashboard UI** — login, protected layout, leads table, filters, forms, states.
6. **Agent core** — `LLMProvider` interface + Groq implementation, tool registry, search/get tools, agent loop, `/chat` endpoint.
7. **Agent write tools** — create, update, bulk status, notes, confirmation/clarification rules.
8. **Chat UI + integration** — conversation sidebar, typing indicator, tool-call cards, refresh leads after mutations.
9. **Hardening** — rate limiting, helmet, CORS, tests (leads service + agent tool execution with mocked LLM), README.

### Phase completion checklist

- [x] Phase 1: `npm install`, `npm run typecheck`, `npm run lint`, `npm run build` pass; API `/health` and 404 error shape verified.
- [x] Phase 2: `npm run db:validate` / `prisma generate`, `migrate deploy` and `db:seed` all succeeded against Neon.
- [x] Phase 3: register/login/logout/me + JWT httpOnly cookie + auth/RBAC middleware; verified with live requests (login, me, 401, conflict, validation, logout).
- [x] Phase 4: leads repository/service/controller/routes, filters + pagination, RBAC scoping, activity logging; verified live (scoping, filters, create/update/bulk/delete, activities, error shapes).
- [x] Phase 5: login, protected layout + middleware, leads table/filters/pagination, add/edit modal, inline status, delete confirmation, detail/audit page; verified in browser as ADMIN and AGENT.
- [x] Phase 6: Groq `LLMProvider`, tool registry + read tools (`search_leads`, `get_lead`, `get_lead_stats`), persisted history, agent loop (max 8), `/chat` + conversation endpoints; verified live with real Groq key (stats, context follow-up, zero results, RBAC error).
- [x] Phase 7: write tools (`create_lead`, `update_lead`, `update_lead_status`, `add_note`, `delete_lead`), bulk/delete confirmation enforcement, clarification rules, `actor: agent` audit metadata; verified live with real Groq key.
- [x] Phase 8: chat UI (conversation sidebar, typing indicator, collapsible tool-call/result cards) + cross-tab leads refresh via BroadcastChannel; verified in browser with real Groq calls.
- [x] Phase 9: rate limiting (API/auth/chat), CORS/helmet finalized, 22 Vitest tests for leads service + agent tool execution/loop with mocked LLM; verified 429 error shape and security headers.
- [ ] Phase 3+: wait for user go-ahead before starting.

## Local setup

1. `npm install`
2. Create `apps/api/.env` locally (gitignored) with `DATABASE_URL` (Neon connection string with `?sslmode=require`), a long random `JWT_SECRET`, and `GROQ_API_KEY`. Variable list is in `technology.md`.
3. `npm run db:generate && npm run db:migrate && npm run db:seed`
4. `npm run dev`
