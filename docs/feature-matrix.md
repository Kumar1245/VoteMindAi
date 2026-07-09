# VoteMind AI Feature Matrix

This is the implementation contract for the full product. A feature is not marked complete merely because a folder exists.

| Area | Scope | Current state | Production completion criteria |
|---|---|---|---|
| Platform | TypeScript, API envelope, validation, errors, security, Docker, CI | Foundation working | observability, secrets manager, integration/load tests |
| Authentication | Email/password, OTP, Google OAuth, JWT rotation, RBAC | JWT login + role middleware | OTP provider, OAuth callbacks, refresh-session reuse detection |
| Organizations | campaign tenancy, members, permissions, audit log | Designed | organization models and mandatory repository scoping |
| Geography | state/district/constituency/block/village/ward | Model + read API | official Punjab codes, GIS import, parent validation |
| Election data | elections, results, turnout, margins, provenance | Result model + read API | ECI importers, normalization, source reconciliation |
| Candidates | profile, party, affidavit, comparison | Model + list/create API | MyNeta/ECI import, images, profile and comparison UI |
| Surveys | builder, publish, responses, geo analysis, CSV | Core schemas + list/create API | validated builder, public collector, dedupe, weighting, exports |
| Campaigns | 30/60/90-day plans, tasks, volunteers, meetings | Task schema + API | plan generator, calendar, assignments, notifications |
| News | ingestion, district relevance, sentiment, categories | Article schema + feed API | provider adapters, BullMQ jobs, dedupe and model evaluation |
| Community | demographic/community signals | Architecture only | lawful taxonomy, aggregation, privacy thresholds |
| Prediction | probability, support, confidence, drivers | prompt contract + dashboard output | calibrated model, backtesting, feature snapshots, monitoring |
| AI Copilot | retrieval, tools, citations, JSON answers | Architecture only | permission-filtered RAG, structured validation, cost controls |
| Reports | PDF/CSV exports and scheduled reports | UI workspace | report queue, templates, R2 signed URLs |
| Speech | local-issue speech generation | Architecture only | prompts, citations, safety review, editor/versioning |
| Manifesto | issue-cluster manifesto drafting | Architecture only | grounded workflow, approval/version history |
| Subscription | Free/Premium/Candidate/Consultant/Enterprise | plan schema | entitlement middleware, atomic credit ledger, admin UI |
| Payments | Razorpay orders, invoices, webhooks | Architecture only | raw-body signature check, idempotency, reconciliation |
| Realtime | notifications and chat events | Socket.io server foundation | authenticated rooms, Redis adapter, delivery persistence |
| Storage | uploads, reports, affidavit documents | Architecture only | R2 adapter, malware scanning, signed URLs and retention |
| Administration | users, plans, imports, moderation, health | Architecture only | admin APIs/UI and immutable audit actions |

## Required implementation order

1. Organizations, refresh sessions, RBAC permissions, audit logs, and subscription entitlements.
2. Punjab geography importer and election-result ingestion with provenance.
3. Candidate profiles and comparison UI.
4. Survey builder, response collection, weighting, and export.
5. News ingestion and campaign task/volunteer operations.
6. Statistical prediction model and evaluation pipeline.
7. Cited RAG copilot, reports, speech, manifesto, and campaign strategist.
8. Razorpay, R2, Google OAuth, notifications, observability, load testing, and security review.

Real provider credentials and authoritative datasets are mandatory for production completion; generated sample data must never be presented as live election intelligence.
