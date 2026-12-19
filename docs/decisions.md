# Initial Architecture Decisions

| Topic | Initial decision | Status |
|---|---|---|
| Backend framework | Hono + TypeScript + Node.js | Selected for scaffold |
| Public API style | REST + JSON, versioned under `/api/v1` | Selected |
| API specification | OpenAPI 3.1 | Selected |
| Validation | Zod at request/response boundaries | Selected |
| Database | Not selected | Team decision required |
| Identity provider | Not selected; generic JWT/JWKS verifier supplied | Team decision required |
| AI service runtime | Separate service/repository; Python FastAPI is a proposal | AI team decision |
| AI integration | Backend calls AI over internal HTTP API | Selected |
| AI evaluation input | User-reviewed transcript, not raw audio | P0 contract |
| AI data ownership | AI service does not connect to main application DB | Selected boundary |
| Raw audio | Not persisted by default | PRD requirement |
| Retry behavior | Idempotency key reused for retries of the same logical evaluation | Contract requirement |

## Before production

- Select database and implement migrations, backups and per-user row ownership.
- Select identity provider and configure issuer/audience/JWKS.
- Add registration/login and consent flows.
- Add production rate limiting and request-size controls at the gateway.
- Review data retention, deletion, child-safety and consent requirements.
- Add integration tests between Backend and AI/ML.
