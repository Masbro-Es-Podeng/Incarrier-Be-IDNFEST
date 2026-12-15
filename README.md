# INKARIER Backend — Hono Starter

Starter repository for the INKARIER Backend using Hono + TypeScript + Node.js.

> This is an initial scaffold, not a completed production backend. It intentionally does not choose a database or identity provider on behalf of the team.

## Requirements

- Node.js 22+
- npm 10+

## Run locally

```bash
npm install
cp .env.example .env
npm install
npm run dev
```

Server default: `http://localhost:3000`

## Available routes

| Method | Path | Purpose |
|---|---|---|
| GET | `/health/live` | Process liveness |
| GET | `/health/ready` | Current scaffold readiness |
| GET | `/api/v1` | API version information |
| GET | `/api/v1/me` | Current authenticated user |

Local development auth example:

```bash
curl http://localhost:3000/api/v1/me \
  -H "X-Dev-User-Id: local-user-001"
```

`AUTH_MODE=dev` is for local development only. It accepts a development user ID header and is not real authentication. The application refuses to start in production with this mode. Environment variables are loaded from `.env` using `dotenv`.

## Production JWT configuration

The generic JWT/JWKS middleware is included as an integration point. Configure the issuer, audience and JWKS URL from the identity provider selected by the team:

```env
NODE_ENV=production
AUTH_MODE=jwt
AUTH_JWKS_URL=https://identity.example.com/.well-known/jwks.json
AUTH_ISSUER=https://identity.example.com/
AUTH_AUDIENCE=inkarier-api
```

Do not use the example identity values above. Replace them with the actual provider configuration.

## Backend ↔ AI/ML contract

Send `docs/ai-service.openapi.yaml` to the AI/ML teammate. It defines:

```http
POST /internal/v1/evaluations
```

The Backend client is already prepared in:

```text
src/clients/ai-service.client.ts
```

Configure:

```env
AI_SERVICE_BASE_URL=http://localhost:8000
AI_SERVICE_API_KEY=your-local-service-secret
AI_SERVICE_TIMEOUT_MS=30000
```

The Backend client sends a service Bearer credential, `X-Request-Id`, and `Idempotency-Key`. It validates the AI response against the shared Zod schema in `src/schemas/ai-evaluation.ts`.

The client is not yet exposed through a public interview route. Add that route only after session/turn persistence and ownership checks are implemented.

## Scripts

```bash
npm run dev        # development server with reload
npm run typecheck  # TypeScript check
npm run test       # test suite
npm run build      # compile to dist/
npm run start      # run compiled server
```

## Suggested commit

```bash
git init
git add .
git commit -m "chore(backend): scaffold Hono API and AI service contract"
```

## Project structure

```text
src/
├── app.ts
├── server.ts
├── index.ts
├── config/
│   └── env.ts
├── middleware/
│   ├── auth.ts
│   └── request-id.ts
├── routes/
│   ├── health.ts
│   └── me.ts
├── clients/
│   └── ai-service.client.ts
├── schemas/
│   └── ai-evaluation.ts
└── types/
    └── app.ts

docs/
├── architecture.md
├── ai-service-contract.md
└── ai-service.openapi.yaml
```

## Deliberately not implemented yet

1. Database provider, schema and migrations.
2. Registration/login/logout/password reset endpoints.
3. User, profile, consent, RIASEC, session, turn and report persistence.
4. Public evaluation endpoint and ownership checks.
5. Production rate limiting backed by a shared store/API gateway.
6. STT upload and TTS endpoints; define these separately after agreeing on audio formats, consent and processing behavior.

These are not silently mocked. They are explicit next implementation decisions for the team.
