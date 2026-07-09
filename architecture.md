# VoteMind AI — Production Architecture

VoteMind is a multi-tenant political intelligence platform. The architecture starts as a modular monolith, with boundaries designed so high-load capabilities can later be extracted into services without rewriting domain logic.

## System map

```mermaid
flowchart LR
  U[Web / mobile users] --> CDN[Cloudflare CDN + WAF]
  CDN --> WEB[Next.js application]
  CDN --> API[NGINX / API gateway]
  WEB --> API
  API --> AUTH[Identity + RBAC]
  API --> MOD[Domain modules]
  API <--> WS[Socket.io gateway]
  MOD --> MONGO[(MongoDB Atlas)]
  MOD --> REDIS[(Redis cache)]
  MOD --> QUEUE[BullMQ queues]
  QUEUE --> WORKERS[AI / ingestion workers]
  WORKERS --> OPENAI[OpenAI + embeddings]
  WORKERS --> VECTOR[(Atlas Vector Search)]
  WORKERS --> R2[(Cloudflare R2)]
  SOURCES[ECI / OGD / news / uploads] --> INGEST[Ingestion pipeline]
  INGEST --> QUEUE
```

## Repository boundaries

```text
frontend/src/
  app/                  # App Router pages and route layouts
  components/           # shared UI and domain presentation
  hooks/                # query and browser orchestration
  lib/                  # API client and infrastructure adapters
  modules/              # feature-owned UI, contracts, and actions
  providers/            # React application providers
  schemas/              # client-side Zod schemas
  services/             # API-facing feature services
  store/                # small client-only state; server state stays in React Query
  types/                # shared frontend contracts

backend/src/
  common/               # errors, response envelopes, primitives
  config/               # validated environment and connections
  middlewares/          # auth, RBAC, tenancy, plans, errors
  modules/
    <feature>/
      *.routes.ts        # route composition
      *.controller.ts    # HTTP translation only
      *.validation.ts    # untrusted input parsing
      *.service.ts       # domain use cases and transactions
      *.repository.ts    # persistence queries
      *.model.ts         # Mongoose schema and indexes
      dto/ interfaces/ jobs/ prompts/ helpers/
  queues/                # queue registration and workers
  integrations/         # OpenAI, Razorpay, R2, Google, news providers
```

The current working vertical slice is `auth -> analytics overview -> dashboard`. Legacy JavaScript stubs remain temporarily as migration references but are excluded from the TypeScript build.

## Domain model

Every tenant-owned collection includes `organizationId`, and geographic facts reference stable IDs rather than copied names.

| Collection | Important indexes / notes |
|---|---|
| users | unique email; organization and status |
| refresh_tokens | hashed token, user, session, expiry TTL |
| subscriptions | organization, status, plan, renewal |
| states/districts/constituencies/villages | official code, parent, geo `2dsphere` |
| candidates | election, constituency, normalized name, party |
| election_results | unique election + constituency + candidate |
| surveys | organization, status, geography, published date |
| survey_responses | survey + respondent hash; geography; compound time indexes |
| news_articles | canonical URL hash unique; geography; published date |
| sentiments | source type/id, model version, timestamp |
| campaign_tasks | organization, assignee, status, due date |
| predictions | constituency, model version, generated date |
| chat_sessions/messages | organization/user/session; archive hot messages |
| payments | provider payment/order unique; webhook idempotency key |
| audit_logs | organization, actor, action, resource, immutable timestamp |

High-volume time series such as responses, events, and messages are partition candidates. MongoDB Atlas Search and Vector Search avoid a separate vector database in the first production phase.

## AI copilot workflow

```mermaid
sequenceDiagram
  actor C as Candidate
  participant O as Chat orchestrator
  participant R as Retrieval services
  participant P as Prediction engine
  participant L as LLM

  C->>O: "Will I win?"
  O->>R: election history + demographics
  O->>R: recent surveys + weighted samples
  O->>R: news + sentiment + field reports
  R-->>O: cited, permission-filtered evidence
  O->>P: normalized feature snapshot
  P-->>O: probability, confidence, drivers
  O->>L: structured evidence + prompt version
  L-->>O: validated JSON recommendation
  O-->>C: answer + confidence + citations + caveats
```

AI output is never the source of truth. Every response carries prompt/model versions, retrieval citations, confidence, and a reproducible feature snapshot. Predictions should use a calibrated statistical/ML model; the LLM explains results but does not invent the probability.

## Scaling toward one million users

1. Stateless API containers behind a load balancer; JWT access tokens and rotating server-side refresh sessions.
2. Tenant-aware authorization on every repository query. RBAC alone is insufficient without object-level checks.
3. Redis for bounded caches, distributed rate limits, Socket.io adapter, idempotency, and BullMQ.
4. Separate worker pools for ingestion, OCR, embeddings, reports, and notifications. Each queue has retries, dead-letter handling, and concurrency limits.
5. Mongo read replicas first; shard only after measured query patterns justify it. Prefer compound indexes and cursor pagination over premature sharding.
6. R2 + CDN for documents and exports. APIs return signed, short-lived URLs.
7. OpenTelemetry traces, structured logs, Sentry, queue metrics, model cost dashboards, and audit logs.
8. Progressive rollouts and provider circuit breakers. The dashboard remains available if OpenAI or a news source is down.

## Security baseline

- Argon2id or bcrypt password hashes; OTP and refresh token hashes are never stored in plaintext.
- Rotating refresh tokens with reuse detection and session revocation.
- Helmet, strict CORS, request size limits, rate limiting, validation, Mongo sanitization, and CSRF protection for cookie-backed mutations.
- Organization scoping, RBAC, plan entitlements, credit reservations, and immutable audit records.
- Razorpay signatures verified against the raw request body with idempotent webhook processing.
- Secrets supplied by a cloud secret manager; no production secrets in images or source control.
- Encryption at rest, TLS everywhere, backups with restore drills, data retention controls, and India privacy-law review.

## Delivery phases

### Phase 1 — Punjab data foundation

- Auth, organizations, roles, subscriptions, audit trail.
- Punjab geography and 2022 Assembly / 2024 Lok Sabha import pipelines.
- Candidate profiles and normalized election results.
- Dashboard, candidate directory, and source provenance.

### Phase 2 — Ground intelligence

- Survey builder, offline-friendly response capture, quality controls, CSV export.
- News ingestion, deduplication, district relevance, sentiment queues.
- Volunteer and campaign task operations.

### Phase 3 — Decision intelligence

- Calibrated prediction service with backtesting.
- RAG copilot with citations and structured output.
- 30/60/90-day planning, reports, speech, and manifesto workflows.

### Phase 4 — Commercial platform

- Razorpay subscriptions, invoices, credits, plan limits.
- Google OAuth, enterprise SSO, advanced admin and observability.
- Load testing, disaster recovery, security review, and staged Punjab beta.
