# VoteMind AI

Political intelligence and campaign operations for Indian elections, beginning with a Punjab-focused data foundation.

## What works now

- Next.js 15 TypeScript application with landing, authentication, responsive command center, and feature workspaces.
- React Query + Axios API integration with an offline preview snapshot.
- Express TypeScript API with validated environment, security middleware, request IDs, versioned routes, consistent response envelopes, and Socket.io.
- Working health, preview login, and dashboard overview endpoints.
- Optional local MongoDB and Redis connections; required in production.
- Docker Compose, NGINX, and GitHub Actions foundations.

The preview login is available only outside production:

```text
candidate@votemind.ai
VoteMind2027!
```
# This is Prediction App 
## Run locally

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

In another terminal:

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000`. The API health endpoint is `http://localhost:4000/api/v1/health`.

For containers:

```bash
docker compose up --build
```

NGINX exposes the combined application at `http://localhost:8080`.

## Important status

This repository now has a sound production foundation and one end-to-end vertical slice. It is not honest to call every requested domain production-complete yet: payments, OTP delivery, Google OAuth, ingestion, surveys, prediction training, RAG, and worker queues require provider credentials, real datasets, acceptance criteria, and dedicated implementation phases.

See [architecture.md](./architecture.md) for module boundaries, data design, AI workflow diagrams, security, scale, and the delivery sequence.
