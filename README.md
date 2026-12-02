# NexusOps AI
AI-assisted IT service triage: RAG over SOP runbooks (pgvector) + Gemini structured outputs + human-in-the-loop learning.

## Quick start
```bash
cp .env.example .env        # add GEMINI_API_KEY
npm install
npm run db:up               # PostgreSQL 16 + pgvector
npm run db:push             # create tables from Drizzle schema
npm run db:seed             # 15 runbooks + 12 tickets (embedded and clustered) + 2 demo users
npm run dev:api             # http://localhost:3001/health
npm run dev:web             # http://localhost:5173 (proxies /api to :3001)
```

## Web app
React + TypeScript + Tailwind CSS + TanStack Query (`apps/web`). Use the role switcher in the navbar to flip between:
- **Employee View**: submit tickets and watch their status update live.
- **Tech Lead View**: KPI strip, filterable queue, AI Copilot panel (confidence, cited runbooks, editable resolution, approve to knowledge base), and the Knowledge Base explorer with semantic search.

## API
Demo identity is passed as an `x-user-email` header (`employee@nexusops.demo` or `lead@nexusops.demo`).

| Method | Path | Description |
|---|---|---|
| GET | `/users` | Demo users |
| GET | `/tickets?status=OPEN&mine=true` | List tickets (optional status filter; `mine` = caller's own) |
| GET | `/tickets/:id` | Single ticket |
| POST | `/tickets` | Create `{title, description}` and run AI triage |
| POST | `/tickets/:id/triage` | Re-run AI triage |
| PATCH | `/tickets/:id/status` | Set `{status}` |
| POST | `/tickets/:id/approve` | TECH_LEAD only: `{resolution}` resolves the ticket and adds it to the knowledge base |
| GET | `/knowledge` | All runbooks and approved resolutions |
| GET | `/knowledge/search?q=...&limit=4` | Semantic search over the knowledge base |

## Duplicate outage clustering
Every ticket is embedded once on creation. If its cosine similarity to an open ticket from the last 24 hours
exceeds `CLUSTER_SIMILARITY_THRESHOLD` (default `0.82`), both share a `cluster_id`, and the Tech Lead UI shows a
**Major Incident Cluster** badge. After adding the embedding column to an existing database, run
`npm run db:backfill` to embed and cluster older tickets.

## Quality checks
```bash
npm run typecheck
npm run lint
npm test                    # Vitest integration tests (needs `npm run db:up`)
```
Tests run against a separate `nexusops_test` database (override with `TEST_DATABASE_URL`; the name must end in
`_test`) and mock Gemini with deterministic embeddings, so no API key is needed.

## CI & Docker
`.github/workflows/ci.yml` runs typecheck, lint and tests against a pgvector service container, then builds both
images on every push. Images build from the repo root:
```bash
docker build -f apps/api/Dockerfile -t nexusops-api .
docker build -f apps/web/Dockerfile --build-arg VITE_API_URL=https://your-api.example.com -t nexusops-web .
```
The API image expects `DATABASE_URL` and `GEMINI_API_KEY` at runtime and listens on port 3001; the web image is
static nginx on port 80 with the API URL baked in at build time.
