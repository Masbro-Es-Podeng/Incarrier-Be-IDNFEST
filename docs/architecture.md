# INKARIER Backend Architecture

## High-level architecture

```text
Web Frontend
    |
    | HTTPS / JSON
    v
Hono Backend (this repository)
    |-- Authentication / authorization boundary
    |-- User and profile modules (to be implemented)
    |-- RIASEC assessment module (to be implemented)
    |-- Interview session and turn modules (to be implemented)
    |-- Question bank (to be implemented)
    |-- Evaluation orchestrator
    |-- Persistence/repositories (database decision pending)
    |
    | HTTPS / JSON, service credential, idempotency key
    v
AI/ML Service (separate repository)
    |-- STT
    |-- Embedding / semantic retrieval
    |-- STAR evidence extraction
    |-- Deterministic scoring
    |-- LLM feedback writer
    |-- TTS
    |
    v
Hono Backend persists the validated result and returns it to the frontend
```

## Responsibility boundaries

### Backend owns

- User identity and authorization.
- User profiles, consent records, assessment attempts and results.
- Interview sessions, questions, turns and transcript persistence.
- Ownership checks: a user may only access their own data.
- Calling AI/ML and validating its response.
- Persisting the final evaluation and serving it to the frontend.
- API rate limits, request limits, audit metadata and data deletion flows.

### AI/ML service owns

- Model loading and inference.
- STT, embedding, evidence extraction, scoring and feedback generation.
- Model/prompt/rubric version metadata in every evaluation result.
- Returning structured output that matches the OpenAPI contract.

### Important boundary

AI/ML must not connect directly to the application's main database. It receives only the minimum payload required to process one request. Raw audio must not be persisted by default. Backend must check session/turn ownership before calling AI/ML.

## Current scaffold status

Implemented:
- Hono application and Node.js server.
- Request ID propagation.
- CORS and secure response headers.
- Request body size limit for `/api/*`.
- Structured logs that do not include request bodies or query strings.
- Liveness/readiness endpoints.
- Development identity mode and generic JWT/JWKS verification mode.
- AI service HTTP client with timeout, idempotency header and response-schema validation.
- OpenAPI contract for Backend-to-AI evaluation.

Not implemented yet:
- Database connection and migrations.
- Production identity provider configuration.
- Registration, login, logout and password reset.
- User/profile/consent persistence.
- RIASEC, interview session, turn and report business logic.
- Public endpoint that invokes the AI client.
- Production distributed rate limiting and background jobs.

These items are intentionally left for the team to decide and implement after reviewing the scaffold.
