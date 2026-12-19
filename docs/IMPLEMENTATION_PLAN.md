# INKARIER Backend — Implementation Plan

Rencana bertahap (Phase 0–9) sesuai **Blueprint v3.1** dan **PRD v3.0**:

## Phase 0 — Audit & Foundation (COMPLETED)
- Audit struktur repo, `package.json`, TypeScript config, dan koneksi PostgreSQL.
- Standarisasi error handler (`AppError`), `X-Request-Id`, `secureHeaders`, CORS, body limit, rate limiting, dan redacted JSON logger.
- Health check `/health/live` dan `/health/ready`.

## Phase 1 — Database, Drizzle, Migrations & Better Auth (COMPLETED)
- Seluruh skema tabel Blueprint v3.1 di `src/db/schema/` (auth, profile, riasec, career, resources, skills, learning, interview, preparation, governance).
- Migration SQL Drizzle (`src/db/migrations/0000_organic_sauron.sql`) dan runner `npm run db:migrate`.
- Better Auth email/password, Google OAuth (opsional via env), bearer plugin, email verification (dev outbox di non-prod).
- Seeder produksi aman (`db:seed`) dan fixture dev/test terpisah (`db:seed:fixture`).

## Phase 2 — User, Onboarding, Consent & RIASEC (COMPLETED)
- `GET /api/v1/me`, `GET/PATCH /api/v1/profile`, `PATCH /api/v1/onboarding`.
- `GET/POST /api/v1/consents`, `POST /api/v1/consents/:id/revoke` (terpisah per tujuan: microphone, camera, analytics, research, audio_storage).
- `GET /api/v1/assessments/riasec`, `GET/PUT /draft`, `POST /submit`, `POST /retake`, `GET /attempts`, `GET /attempts/:id`.

## Phase 3 — Personalization & Dashboard (COMPLETED)
- `POST /api/v1/personalization/prepare` (6 step nyata di DB + cache fingerprint reuse).
- `GET /api/v1/personalization/preparation/:id` dan `POST /retry`.
- `GET /api/v1/dashboard` dengan empty state jujur.

## Phase 4 — Career Intelligence, Skill Gap, Roadmap & Learning Hub (COMPLETED)
- `GET /api/v1/careers`, `GET /api/v1/careers/:slug`, `POST /api/v1/careers/compare`.
- `GET /api/v1/career-recommendations`, `POST /hide`, `PUT /api/v1/career-preferences`, `PUT /api/v1/profile/target-careers`.
- `GET /api/v1/skill-profile` (unknown ≠ 0), `PATCH /api/v1/skills/:skillId/progress`, `POST /api/v1/skills/:skillId/evidence`.
- `GET /api/v1/roadmap`, `PATCH /api/v1/roadmap/items/:itemId`.
- `GET /api/v1/learning-resources`, `POST /bookmark`, `PATCH /progress`.

## Phase 5 — Question Bank & Interview Orchestrator (COMPLETED)
- `POST /api/v1/interview/sessions` (3 atau 5 soal terkurasi dari `question_bank`, snapshot immutable).
- `GET /api/v1/interview/sessions`, `GET /api/v1/interview/sessions/:id`, `POST /pause`, `POST /resume`.

## Phase 6 — Transcript, Attempts, AI/ML Client, Evidence Verifier & Deterministic Scorer (COMPLETED)
- `POST /api/v1/interview/sessions/:id/turns/:turnId/attempts`, `PATCH /api/v1/interview/attempts/:attemptId/transcript`.
- `POST /api/v1/interview/attempts/:attemptId/submit` (wajib `Idempotency-Key`), `POST /retry`.
- `src/services/ai-service.client.ts` (`POST /internal/v1/evidence-extractions` dengan Zod, timeout, bounded retry).
- `src/services/evidence-verifier.ts` (verifikasi substring/offset terhadap transkrip, tolak quote palsu).
- `src/services/deterministic-scorer.ts` (hitung skor 6 dimensi STAR deterministik, `INSUFFICIENT_EVIDENCE` → `overall_score = null`).

## Phase 7 — Report & Progress (COMPLETED)
- `GET /api/v1/interview/sessions/:id/report` (rapor lengkap, weak turns, riwayat retry, batas evaluasi).
- `GET /api/v1/progress` (riwayat sesi, tren skor, private streak dari `user_activity_days`).

## Phase 8 — Settings, Privacy, Security Hardening & Admin Foundation (COMPLETED)
- `GET/PATCH /api/v1/settings`.
- `GET /api/v1/privacy/export`, `DELETE /api/v1/interview/sessions/:id`, `DELETE /api/v1/account`.
- `src/modules/admin/` (RBAC admin/editor, content revisions, audit logs).

## Phase 9 — Testing, Dokumentasi & Kesiapan Integrasi (COMPLETED)
- Unit test + End-to-End Integration test (`tests/unit.test.ts`, `tests/app.test.ts`, `tests/mock-ai-server.ts`).
- Dokumentasi lengkap berbahasa Indonesia untuk pemula & tim AI/ML.
- Menunggu tindak lanjut Open Decisions tim (`OPEN_DECISIONS.md`) sebelum rilis produksi publik.
