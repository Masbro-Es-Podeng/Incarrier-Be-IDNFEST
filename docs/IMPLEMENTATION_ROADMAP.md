# Implementation Roadmap — INKARIER

Roadmap ini mengurutkan perubahan berdasarkan dependency dan risiko. Jangan mengerjakan semua modul sekaligus.

## Strategy

**Stabilkan fondasi → satu core interview loop → sambungkan AI → personal learning path → polishing.** Hindari rewrite semua file dalam satu PR. Setiap phase harus bisa di-review, dites dan di-deploy dengan rollback path.

## Phase 0 — Baseline & safety (P0)

### Tasks
- [ ] Buat branch/backup dan pastikan database staging terisolasi.
- [ ] Inventaris endpoint yang benar-benar dipakai FE melalui grep/network log.
- [ ] Catat schema DB aktif dan legacy; jangan drop table.
- [ ] Hapus `.env`, `.git`, credentials dan build artifacts dari bundle handoff.
- [ ] Rotasi secret dalam arsip bila pernah dibagikan di luar trust boundary.
- [ ] Putuskan strategi migrasi akun email/password → Google.
- [ ] Pastikan Google OAuth client staging tersedia.
- [ ] Pastikan AI `INTERNAL_API_KEY` sama dengan BE secret di staging.
- [ ] Ubah AI production config agar kosongnya key/provider mock menyebabkan fail-fast.

### Done when
- Tidak ada secrets di repo/archive.
- Staging memiliki config OAuth dan AI yang jelas.
- Baseline route/data/test matrix terdokumentasi.

## Phase 1 — Auth & access control (P0)

### BE
- [ ] Refactor `requireAuth`: differentiate 401 vs dependency failure.
- [ ] Implement `requireOnboardingComplete`.
- [ ] Terapkan stage guard pada target/interview/learning/report/progress.
- [ ] Pastikan `/me`, onboarding, consent dan privacy bootstrap tetap dapat diakses sesuai policy.
- [ ] Audit every resource query untuk owner scoping.
- [ ] Enforce Google config at production startup.
- [ ] Disable email/password provider sesuai migration policy.
- [ ] Remove bearer plugin jika tidak ada machine client yang sah.
- [ ] Harden AI internal auth fail-fast.

### FE
- [ ] Remove password/register forms.
- [ ] Keep `/register` alias → `/login`.
- [ ] Implement `GuestOnly`, `AuthenticatedOnly`, `OnboardingOnly`, `OnboardingCompleteOnly` behavior.
- [ ] Error state tidak jatuh menjadi guest.
- [ ] Redirect completed user dari `/onboarding`.
- [ ] Revalidate `/me` on app bootstrap and relevant focus/session event.
- [ ] Logout hits server then clears private cache.

### Tests
- [ ] Guest/incomplete/completed route tests.
- [ ] Middleware 401/403/5xx tests.
- [ ] Browser OAuth cookie integration test in staging.
- [ ] User A cannot read User B's target/session/report/path.
- [ ] User cannot call admin APIs without role.

### Done when
Auth flow Google-only works in a real browser, protected APIs deny correctly, onboarding rules consistent across FE and BE, and session errors are not mislabeled as logout.

## Phase 2 — Canonical interview & report (P0)

### Tasks
- [ ] Map lifecycle statuses for sessions, turns, attempts, evaluation and report.
- [ ] Define one score-of-record rubric and dimension vocabulary shared by AI/BE/FE.
- [ ] Ensure final transcript version is frozen before official evaluation.
- [ ] Add idempotency around answer submission, finalization and report generation.
- [ ] Connect/reconcile Review, Summary and Instructor endpoints through BE typed client.
- [ ] Persist derived coaching artifacts with attempt/session and prompt/model version.
- [ ] Treat realtime score only as provisional; do not overwrite final evaluation.
- [ ] Add explicit insufficient evidence UI and API states.

### Tests
- [ ] Valid evidence/quote mapping.
- [ ] Empty/short/ambiguous transcript.
- [ ] Repeated submit/retry does not duplicate evaluation.
- [ ] AI timeout does not destroy session.
- [ ] FE report uses BE score only.

### Done when
One complete interview can reliably produce a report with valid evidence, stable score status, review/summary/instructor and no duplicate score authority.

## Phase 3 — Learning path foundation (P1)

### Tasks
- [ ] Rename product concept: existing static worlds become curated learning library.
- [ ] Add metadata/tags to active content registry.
- [ ] Confirm dimension mapping between official evaluator and AI learning generator.
- [ ] Add eligibility gate using actual completed/evaluated attempts.
- [ ] Add minimal `learning_paths` migration.
- [ ] Add minimal `learning_path_module_attempts` migration.
- [ ] Add AI learning path request/response Zod schemas.
- [ ] Request `redact_answer_keys=true` and persist token/snapshot server-side.
- [ ] Validate returned content refs and dimensions.
- [ ] Change `/learning/path` response to status-aware personal path + library.
- [ ] Add no-data and insufficient-data empty states.

### Tests
- [ ] No interview data → no AI generation.
- [ ] Only one valid answer below threshold → no personal path.
- [ ] Sufficient data → selected modules match weak dimensions.
- [ ] No default dimension appears without evidence.
- [ ] Path is scoped to user and target.
- [ ] Duplicate generation is idempotent.
- [ ] Answer key/token never serialized to FE.

### Done when
A user with valid interview history can get a personal path that explains its source; a user without data sees an honest empty state and can still read curated materials.

## Phase 4 — Module tests & remeasurement (P1)

### Tasks
- [ ] Build public request schema that accepts submissions only.
- [ ] BE loads authoritative test snapshot from path.
- [ ] Connect AI grade endpoint with private answer key/token.
- [ ] Store module attempt/idempotency.
- [ ] Display per-item status; distinguish insufficient evidence.
- [ ] Add next interview CTA to remeasure same target.
- [ ] Compare results only under compatible rubric/evaluation versions.

### Tests
- [ ] Client cannot tamper with correct answer or threshold.
- [ ] Repeated submission replays same result.
- [ ] Insufficient evidence does not appear as incorrect.
- [ ] Another user's path/module cannot be submitted/read.

### Done when
User completes module test and sees result grounded in actual answers; BE owns answer key, score, and attempt history.

## Phase 5 — Progress & product polish (P1/P2)

### Tasks
- [ ] Make progress stats factual and denominator-aware.
- [ ] Connect Tracking AI only when minimum actual history exists.
- [ ] Add help centre page.
- [ ] Split profile from application settings if useful.
- [ ] Align nav labels and routes.
- [ ] Add empty/loading/pending/error UX to all core pages.
- [ ] Accessibility, mobile and voice/text flows verification.

### Done when
Progress never invents trends, settings/privacy actions work server-side, and users can understand how to continue.

## Phase 6 — Admin alignment & legacy deprecation (P2)

### Tasks
- [ ] Decide source of truth for curated content: content-as-code or DB-backed admin publishing. One source only.
- [ ] If content-as-code, deprecate admin CRUD of legacy learning tables and document PR review/publish flow.
- [ ] If DB-backed, create migration path and make FE read the published registry; do not keep both active.
- [ ] Rewire rubric/question/model manifests to actual AI usage.
- [ ] Implement draft/review/publish roles.
- [ ] Add admin health metrics without exposing PII.
- [ ] Mark unused endpoints deprecated and log usage.
- [ ] Drop legacy schema only after backup, data migration, production observation and approval.

### Done when
Every admin screen changes an active production concern. No admin menu exists solely to CRUD unused tables.

## PR slicing

Ideal PRs:
1. `chore/audit-auth-tests`
2. `fix/auth-session-error-semantics`
3. `feat/google-oauth-only`
4. `fix/onboarding-route-and-api-gates`
5. `feat/interview-coaching-adapters`
6. `feat/personal-learning-path-persistence`
7. `feat/learning-test-grading`
8. `feat/progress-provenance`
9. `chore/deprecate-legacy-learning-admin`

Each PR should include: scope, behavior changed, DB migration (if any), tests, rollout/rollback, screenshots/API examples as relevant.

## Global Definition of Done

- [ ] TypeScript/Python lint/type checks pass.
- [ ] Unit tests pass.
- [ ] Contract tests pass.
- [ ] Integration tests use isolated database and real cookie/session flow.
- [ ] FE build succeeds.
- [ ] BE build succeeds.
- [ ] AI tests pass with mock and at least a staging provider smoke test.
- [ ] No secret is committed or present in FE artifact.
- [ ] No test fixture score leaks to production data.
- [ ] API ownership and role checks tested.
- [ ] Migrations tested forward and rollback/recovery documented.
- [ ] Observability captures request IDs and errors without raw PII.


## Product readiness gates dari PRD v1.1

Urutan engineering tetap mengikuti tahapan di atas, tetapi klaim rilis harus mengikuti tiga gate berikut:

1. **Indonesian entry-level pilot:** question bank Indonesia dan rubric disetujui, final report stabil, Learning Path generator/grader terintegrasi melalui BE, serta ownership/progress tests lulus.
2. **Bilingual pilot:** `en-US` question bank, rubric descriptors, prompt/fallback, UI glossary, dan test set direview untuk semantic parity. UI locale dan interview locale harus terpisah.
3. **Experienced-level rollout:** konten dan evaluator diuji untuk `junior`, `intermediate`, dan `senior`; keberadaan enum pada schema AI saja tidak dianggap bukti coverage.

Jangan mengaktifkan semua kombinasi bahasa/level hanya karena field API menerima nilainya. Release gating harus berdasarkan konten yang approved dan hasil evaluasi yang tervalidasi. Lihat `PRODUCT_SPEC.md` bagian 13 untuk rincian.
