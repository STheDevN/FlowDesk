# FlowDesk 2.0

> **AI Engineering Operations & Workflow Intelligence Platform** — built around a strict ₹0 MVP stack.

FlowDesk turns meeting transcripts, audio recordings, and rough developer notes into structured action trackers, human-approved Jira tickets, Confluence documentation, Slack standups, and weekly impact reports grounded in real workspace data.

---

## Tech Stack (₹0 MVP)

- **Framework:** Next.js 16 (App Router, Server Actions, Route Handlers)
- **Language:** TypeScript + Tailwind CSS v4
- **Database:** Neon PostgreSQL + Prisma 5
- **Auth:** Auth.js v5 (`next-auth@beta`, Prisma Adapter, Credentials + optional GitHub/Google OAuth)
- **AI Engine:** Vercel AI SDK — **Groq** (primary) + **Google Gemini** (fallback) + Groq Whisper audio transcription
- **Security:** AES-256-GCM OAuth token vault, CSRF `state` cookies + PKCE (Teams), workspace-scoped RBAC, atomic AI quota ledger, HMAC webhook helper
- **Hosting:** Provider-agnostic Next.js — deployable on **Vercel Hobby via CLI** (`vercel --prod`, no GitHub auto-deploy dependency) or **Cloudflare Workers / OpenNext**

---

## Local Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env` and fill in:
- `DATABASE_URL` & `DIRECT_URL` (Neon PostgreSQL free tier)
- `AUTH_SECRET` (`npx auth secret` or `openssl rand -base64 32`)
- `ENCRYPTION_KEY` (`openssl rand -hex 32`)
- `GROQ_API_KEY` and/or `GEMINI_API_KEY`

### 3. Push schema & generate client
```bash
npx prisma generate
npx prisma db push
# Optional demo seed (idempotent; refuses to run in production without ALLOW_PROD_SEED=true)
npx ts-node --compiler-options '{"module":"CommonJS"}' prisma/seed.ts
```

### 4. Run locally
```bash
npm run dev
```

---

## Integration Priority (Roadmap)

1. **GitHub** (Free) — Repo sync, commits/PRs, real issue creation, webhooks
2. **Jira Cloud** (Free dev site) — Atlassian 3LO OAuth + `cloudId`, REST v3 ticket creation after approval
3. **Slack** (Free tier limits) — Block Kit standups/summaries, bot scopes, slash commands
4. **Confluence Cloud** (Free dev site) — Shared Atlassian OAuth, REST v2 meeting minutes & weekly reports
5. **Microsoft Teams** *(Planned for future development)* — Entra ID scaffolding is ready; live channel posting & transcripts require an eligible Microsoft 365 organization tenant and license.

---

## Deployment Note

Due to potential GitHub-based auto-deploy restrictions, FlowDesk deploys cleanly via CLI:
```bash
npx vercel --prod
```
Keep all scheduled jobs hitting `/api/cron/*` authenticated with `CRON_SECRET`, and monitor uptime via `/api/health`.
