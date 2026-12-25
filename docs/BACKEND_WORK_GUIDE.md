# Backend Work Guide

## Responsibility
BE/Hono owns authentication/session integration, authorization, user/resource ownership, PostgreSQL persistence, business rules, AI orchestration, canonical reports, Learning Path snapshots, attempts, and progress.

## Required request flow
Browser/FE → authenticated BE route → Zod validation → domain/service authorization → persistence and/or private AI client → response mapping. AI results are not authoritative application state until BE validates and persists them.

## AI integration boundary
The AI repository contains the feature implementation. BE should integrate existing endpoints through a typed private client, enforce internal authentication, validate Pydantic-compatible schemas, handle timeout/retry/idempotency, redact internal fields, and persist provenance. Do not duplicate AI prompts/scoring logic in BE.

## Data rules
- Derive user ID from server session.
- Scope every user-owned query by authenticated user.
- Snapshot target context and relevant version metadata when an interview session begins.
- Persist one canonical final evaluation/report per completed session.
- Treat realtime assessment as provisional.
- Store Learning Path source evaluation, rubric/model/prompt versions, locale, and generated snapshot.
- Grade against a server-stored test snapshot; never trust answer keys sent by FE.
- Use transactions/idempotency for writes that can be retried.

## Migration rules
Inspect schema, indexes, constraints, existing rows, and consumers before migration. Provide rollback/backup strategy. Don't drop legacy tables or routes based only on naming or apparent non-use.
