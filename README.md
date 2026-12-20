# PropFlow

PropFlow is a personal project for managing property marketing campaigns and
capturing leads from public campaign pages. It provides a small admin workspace
for campaigns, leads, and follow-up drafts, plus a public landing page per
campaign with a lead intake form.

The project is built as a local-development MVP. Production hosting and
deployment are not configured.

---

## Overview

PropFlow covers two main flows:

- **Admin workspace** — sign in to manage campaigns, review incoming leads, and
  inspect follow-up status from a dashboard.
- **Public campaign page** — visitors view an active property campaign and
  submit their contact details through a validated lead form.

An n8n workflow drafts a follow-up message for each new lead and reports the
result back to the backend through an internal callback.

---

## Main Features

- **Admin authentication** — Supabase Auth with an admin role check
  (`app_metadata.role`), protected admin routes, and sign out.
- **Campaign management** — create, edit, and deactivate campaigns with unique
  slugs; new campaigns are active by default.
- **Public campaign page** — active campaigns only (inactive or unknown slugs
  return 404), public fields, lead form, and a privacy notice.
- **Lead intake** — server-side validation, phone number rules, duplicate
  prevention per campaign, and persistence in Supabase.
- **n8n follow-up workflow** — webhook triggered after a lead is stored with a
  whitelisted payload (no phone or email), draft follow-up generation, and an
  internal callback with a shared-secret header and idempotent status updates.
- **Leads management** — list, search by name or phone, filter by campaign and
  follow-up status, and a lead detail view.
- **Dashboard** — summary metrics (total leads, active campaigns, processed
  and pending leads) and recent leads with navigation.
- **AI caption workspace (under evaluation)** — an admin page and API route
  exist for drafting and saving captions, but the external AI provider
  integration is still under evaluation and has not been verified end-to-end.
- **Security controls** — verified admin JWTs, Zod input validation, phone
  validation, row level security with revoked anon/authenticated access as
  defense in depth, timing-safe internal callback verification, and no raw
  HTML rendering.

---

## Technology Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS
- **Backend:** Node.js, Express (ES modules), Zod
- **Database & Auth:** Supabase local stack (PostgreSQL + Auth)
- **Automation:** n8n (local Docker) for follow-up drafts
- **AI:** provider under evaluation — no provider or model is fixed
- **Testing:** Vitest and supertest

---

## Architecture Overview

```text
React SPA (admin + public pages)
        │  JSON over HTTP (Bearer token on admin routes)
        ▼
Express API
  ├── Auth and authorization (Supabase JWT + admin role)
  ├── Validation (Zod) and domain services
  └── Integrations (n8n webhook, internal callback, AI provider)
        │
        ├──▶ Supabase local stack (Postgres + Auth)
        ├──▶ n8n workflow (follow-up draft + callback)
        └──▶ AI provider (under evaluation)
```

- The Express API is the primary authorization layer. Row level security is
  enabled on database tables with anon/authenticated access revoked as an
  additional layer of defense.
- The public campaign page is rendered outside the admin layout.
- After a lead is saved, the backend calls the n8n webhook. n8n drafts a
  follow-up message and reports back to the internal callback endpoint, which
  updates the lead status idempotently.

---

## Project Structure

```text
propFlow/
├── docs/                    # Product, architecture, API, database, security, and integration docs
├── n8n/                     # Follow-up workflow template
├── server/
│   ├── .env.example         # Backend environment template
│   ├── src/                 # Express app, middleware, routes, schemas, services
│   └── test/                # Backend test suite (Vitest + supertest)
├── src/                     # React SPA (components, pages, lib, styles)
├── supabase/                # Local Supabase config and SQL migration
├── .env.example             # Frontend environment template
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

Further documentation is available in the `docs/` directory (API contract,
database schema, security notes, integrations, and architecture).

---

## Getting Started

### Prerequisites

- Node.js and npm
- Docker (for the local Supabase stack and n8n)
- Supabase CLI — included as a project dev dependency and invoked with
  `npx supabase`

### 1. Install dependencies

```bash
npm install
```

### 2. Start Supabase locally

```bash
npx supabase start
npx supabase db push
npx supabase status
```

- Supabase API: `http://127.0.0.1:54521`
- Local Studio: `http://localhost:54523`
- Database port: `54522`, Inbucket: `54524` (from `supabase/config.toml`)
- Copy the service role key and anon key from `npx supabase status` output
  into the environment files below.
- Create an admin user in Supabase Auth and set `app_metadata.role` to
  `admin` for that user.

### 3. Configure environment files

Create `server/.env` (never commit this file):

```env
SUPABASE_URL=http://127.0.0.1:54521
SUPABASE_SERVICE_ROLE_KEY=<from supabase status>
AI_BASE_URL=<AI provider base URL>
AI_MODEL=<AI model name>
AI_API_KEY=<AI provider API key>
N8N_WEBHOOK_URL=http://localhost:5679/webhook/lead-followup
N8N_WEBHOOK_TIMEOUT_MS=5000
N8N_SHARED_SECRET=<random shared secret>
INTERNAL_CALLBACK_URL=http://host.docker.internal:3001/api/internal/followups/result
PORT=3001
CORS_ORIGIN=http://localhost:5173
```

Create the root `.env` (never commit this file):

```env
VITE_SUPABASE_URL=http://127.0.0.1:54521
VITE_SUPABASE_ANON_KEY=<from supabase status>
VITE_API_BASE_URL=http://localhost:3001
```

Notes:

- `VITE_*` variables are exposed to the browser. Never put server secrets in
  `VITE_*` variables.
- The AI provider, model, and endpoint are under evaluation; configure the
  `AI_*` variables for whichever provider you intend to use locally.
- Both `.env` files are gitignored. `.env.example` files list the variable
  names without real credentials.

### 4. Set up n8n (for follow-up drafts)

1. Run a local n8n instance (for example with Docker) and make it reachable at
   the webhook URL configured in `N8N_WEBHOOK_URL`.
2. Import `n8n/workflow-lead-followup.json`.
3. Create a Header Auth credential for the `X-Internal-Secret` header with the
   same value as `N8N_SHARED_SECRET`, and bind it to the workflow's callback
   nodes (the workflow references the credential name `propflow-internal`).
4. Activate the workflow so the webhook path `/webhook/lead-followup` is live.

If n8n is not available, leads are still stored by the backend, but follow-up
status will remain `pending` until a callback is received.

### 5. Run the application

Run the frontend and backend in separate terminals:

```bash
# Terminal 1 — frontend (Vite)
npm run dev

# Terminal 2 — backend (Express)
npm run dev:server
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:3001`
- Health check: `GET http://localhost:3001/api/health`
- Admin sign in: `http://localhost:5173/login`
- Public campaign page: `http://localhost:5173/c/<slug>`

---

## Testing

Backend tests use Vitest and supertest:

```bash
npm test
```

The suite includes 52 tests across 11 files covering API routes, authentication
and authorization, validation, 10 security tests, and an API integration happy
path. Supabase and external HTTP services are mocked in the tests, so no live
Supabase, n8n, or AI provider is required to run them.

Other useful checks:

```bash
npx tsc --noEmit   # Type-check frontend
npm run build      # Type-check and build frontend assets
```

Browser verification is done manually. There is no browser automation suite
in this project.

---

## Current Status and Limitations

- **Local MVP:** the application runs locally with the Supabase local stack.
  Production infrastructure, hosting, and deployment are not decided or
  configured.
- **AI integration under evaluation:** the AI caption UI and API route exist,
  but the external provider integration has not been verified end-to-end. No
  specific AI provider or model is fixed in this project.
- **Follow-up drafts only:** the n8n workflow produces draft follow-up
  messages; it does not send messages through any channel.
- **No retry queue:** if the n8n callback never arrives, a lead remains
  `pending`. There is no background retry worker.
- **Manual browser verification:** frontend behavior is verified manually. A
  few manual checks are still pending, including the public form success state,
  visual XSS verification, and loading/empty/error state polish.
- **Not implemented:** rate limiting on public endpoints, form honeypot,
  pagination, advanced security logging, real message delivery, social
  publishing, scheduling, multi-tenant support, analytics, payments/booking,
  and photo galleries.
