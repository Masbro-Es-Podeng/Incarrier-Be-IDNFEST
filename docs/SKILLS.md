# SKILLS.md — Repeatable Engineering Playbooks

Playbooks ini dipakai AI coding agent dan engineer saat mengerjakan jenis task berulang. Ikuti langkah spesifik per task; jangan memakai satu prompt generik untuk semua.

## Skill 1 — Repository reconnaissance

**Trigger:** task baru, repo tidak dikenal, bug lintas FE/BE/AI.

### Workflow
1. Buka README dan package/config manifests.
2. Temukan route entry point, auth/session, domain modules, DB schema, AI client, tests.
3. `grep` untuk route/API/function yang disebut task.
4. Cari pemanggil dan semua consumer dari symbol tersebut.
5. Bandingkan FE request type ↔ BE Zod ↔ AI Pydantic.
6. Klasifikasikan temuan: implemented, referenced-only, orphaned/legacy, unverified.
7. Buat diagram alur current-state.
8. Usulkan smallest viable plan dan test plan.

### Output wajib
- file path + symbol;
- current behavior;
- mismatch/bug;
- recommended change;
- tests to add;
- risks.

### Do not
- Jangan menebak bahwa route terpakai hanya karena ada file.
- Jangan menyimpulkan AI feature sudah terintegrasi karena endpoint ada.
- Jangan delete dead code sebelum usage audit.

## Skill 2 — OAuth-only auth refactor

**Trigger:** mengubah sign-in, OAuth, session, guards, onboarding access.

### Workflow
1. Audit Better Auth config dan auth table schema.
2. Inventaris provider yang aktif, env requirements, callback URL, trusted origins, cookie config.
3. Putuskan strategi migrasi existing password accounts sebelum menonaktifkan password.
4. Buat test helper untuk session yang tidak bergantung pada endpoint password produksi.
5. Refactor BE `requireAuth` agar `null session` berbeda dari infrastructure error.
6. Implement `requireOnboardingComplete`; pilih route groups yang tepat.
7. Buat FE guard state matrix dan test seluruh state: loading, guest, authenticated incomplete, complete, unavailable.
8. Implement Google-only login page dan `/register` alias.
9. Uji OAuth flow pada real browser + staging callback.
10. Uji logout, cookie invalidation, reload, cross-origin rejection dan user data ownership.

### Acceptance checklist
- [ ] No password fields/forms.
- [ ] No password sign-up/sign-in route enabled in production.
- [ ] Google OAuth config fail-fast.
- [ ] Session cookie HttpOnly/Secure policy correct.
- [ ] `/me` is routing source-of-truth.
- [ ] Incomplete user blocked from core API.
- [ ] Completed user redirected away from onboarding/auth pages.
- [ ] Session service error does not masquerade as guest.
- [ ] User A cannot access User B resources.
- [ ] Account migration plan documented.

## Skill 3 — AI endpoint integration (BE adapter)

**Trigger:** FE feature needs AI Review/Summary/Instructor/Tracking/Realtime/Path/Grade.

### Workflow
1. Open exact AI route and Pydantic schema.
2. Read service implementation for fallback behavior, model metadata, data provenance and error cases.
3. Define when feature is called; avoid calling on every page render.
4. Define BE source-of-data and authorization; load data by authenticated owner.
5. Add BE Zod request/response schema exactly aligned to Python models.
6. Implement typed AI client method with timeout, request ID, private key and retry policy.
7. Validate response before persistence/serialization.
8. Persist derived artifact with source IDs/version when historical consistency matters.
9. Map AI errors to stable application errors.
10. Add contract tests + integration smoke test.

### Acceptance checklist
- [ ] AI endpoint cannot be called by FE directly.
- [ ] Exact Pydantic schema read.
- [ ] Zod parity tests exist.
- [ ] Private internal key required in production.
- [ ] No unnecessary PII sent.
- [ ] AI response does not control owner or permissions.
- [ ] Version and request ID recorded.
- [ ] Timeout/retry policy defined.
- [ ] Empty/invalid/partial/insufficient response handled.

## Skill 4 — Personal learning path

**Trigger:** implement/generate/update a user learning path.

### Workflow
1. Identify target and completed session(s) from authenticated user.
2. Query only final valid evaluations.
3. Verify source rows are not deleted, pending, failed, superseded or insufficient evidence.
4. Apply configured eligibility threshold (baseline 2 valid evaluated answers).
5. Aggregate score by compatible rubric dimension.
6. Count recurring mistake codes across distinct attempts; require at least 2 observations.
7. Exclude dimensions without real data.
8. Map dimensions to curated content metadata.
9. Request path with max 1–3 modules and answer-key redaction.
10. Validate AI content references and dimensions against allowlists.
11. Persist complete server-side snapshot, provenance, version and private answer token.
12. Return redacted path DTO.
13. On new evaluation, create new path version/supersede old path; do not mutate history.

### Acceptance checklist
- [ ] No data means no generated personal path.
- [ ] `has_session` alone does not satisfy evidence requirement.
- [ ] Invalid/insufficient evaluations excluded.
- [ ] Every focus dimension has evidence.
- [ ] Recurring mistake has repeat evidence.
- [ ] Content key exists in active registry.
- [ ] Answer key/token absent from public DTO.
- [ ] User/target/path ownership enforced.
- [ ] Duplicate generation idempotent.
- [ ] Fallback source visibly labelled.

## Skill 5 — Learning test grading

**Trigger:** test submit, grading, retry, result display.

### Workflow
1. Validate `pathId` and `moduleId` against current user ownership.
2. Check path/module status and whether submission is allowed.
3. Validate submitted item IDs exist in authoritative snapshot.
4. Reject unexpected keys (`correct_option_id`, `expected_elements`, threshold, answer key).
5. Load items, threshold and token from DB snapshot.
6. Call AI grade endpoint using exact Pydantic schema.
7. Distinguish statuses `CORRECT`, `INCORRECT`, `SCORED`, `INSUFFICIENT_EVIDENCE`, `UNANSWERED`.
8. Persist result with idempotency; duplicate returns saved result.
9. Calculate score/passed according to official grader semantics only.
10. Return safe DTO and next action.

### Acceptance checklist
- [ ] Client cannot tamper answer key or threshold.
- [ ] Every submission is stored.
- [ ] Insufficient evidence is separate from incorrect.
- [ ] Retry is idempotent.
- [ ] No score when denominator/evidence invalid.
- [ ] Result references path/module and grader version.

## Skill 6 — Frontend page slicing

**Trigger:** build/refactor a product page.

### Workflow
1. Read PRD section/page route and API contract.
2. Define one page purpose and one primary CTA.
3. List required server data and query owner endpoint.
4. Define page state model: loading/empty/ready/pending/partial/insufficient/error.
5. Keep page container thin; split repeated UI into feature components.
6. Type API payload/response; use central API client.
7. Add accessibility, keyboard and mobile behavior.
8. Ensure navigation guard is not the only access protection.
9. Test empty/no-data and error states, not only populated view.

### Anti-patterns
- one 1000-line page file;
- fake chart fallback;
- duplicate API calls on every rerender;
- localStorage as source of truth for private user data;
- UI status claiming “AI generated” if BE used deterministic fallback;
- primary action with no real backend behavior.

## Skill 7 — Auth and ownership security review

**Trigger:** new route, new DB access, new admin action, report/learning route.

### Checklist
1. Is route private/public explicitly classified?
2. Is `requireAuth` applied at route group?
3. Is onboarding policy applied if this is a core route?
4. Is role restriction applied for admin operation?
5. Does query scope to `authUser.id`?
6. Does request reject caller-supplied owner ID as authority?
7. Are nested resources scoped through parent ownership?
8. Are errors non-leaking?
9. Is access audited if sensitive/admin action?
10. Are positive and negative tests included?

## Skill 8 — Data provenance & progress review

**Trigger:** charts, tracking, score comparisons, progress stats.

### Workflow
1. Identify source DB records and valid status filters.
2. Establish denominator and time window.
3. Exclude deleted/pending/failed/insufficient results when scoring.
4. Confirm rubric/model compatibility between compared results.
5. Show “not enough data” if sample too small.
6. When calling tracking AI, send only real timeline data.
7. Store the IDs used to compute the view/result.
8. Add tooltip/caption explaining source and limitations.

### Rules
- One score is not a trend.
- One module pass is not proof of interview improvement.
- Learning test score and interview score are different measures.
- Do not imply causality from before/after correlation.

## Skill 9 — Legacy deprecation

**Trigger:** removing old LMS/career/RIASEC tables or routes.

### Workflow
1. Search code references, route mounts, tests, jobs and admin screens.
2. Check telemetry/production access logs for usage.
3. Determine whether data must be migrated or exported.
4. Mark route deprecated and remove FE navigation first.
5. Observe no consumers and preserve rollback period.
6. Back up data and test migration on staging.
7. Remove code/schema in a separate reviewed PR.

### Acceptance checklist
- [ ] No active consumer.
- [ ] Migration/backup verified.
- [ ] Rollback documented.
- [ ] API deprecation communicated if external consumers exist.


## Skill 10 — Bilingual content and experience-level readiness

**Trigger:** menambah/mengubah interview question bank, rubric translation, AI prompt, fallback, glossary, atau mengaktifkan bahasa/experience level baru.

### Workflow
1. Baca `PRD.md` dan `PRODUCT_SPEC.md` untuk locale/level allowlist dan product release gates.
2. Pisahkan `ui_locale` dari `interview_locale`; jangan menyimpan satu field `language` sebagai pengganti keduanya.
3. Validasi locale secara eksplisit: `id-ID` atau `en-US`; tolak locale yang tidak didukung.
4. Telusuri normalizer locale pada BE→AI adapter dan seluruh fallback path.
5. Periksa question bank berdasarkan locale, role tags, question type, experience level, status, reviewer, dan version.
6. Periksa rubric descriptor, prompt, coaching output, Learning Path test, error text, dan glossary pada kedua bahasa.
7. Jangan menerjemahkan rubric hanya secara literal; pastikan level descriptor mengukur perilaku yang sama.
8. Uji pertanyaan/feedback dengan sampel fresh graduate dan experienced job seeker; gunakan blind human review untuk kualitas dan bias.
9. Pastikan semua konten yang dipakai production berstatus approved/published.
10. Catat coverage matrix dan release gate yang telah/ belum terpenuhi.

### Acceptance checklist
- [ ] UI locale dan interview locale terpisah di contract.
- [ ] Unsupported locale ditolak, tidak silently fallback ke Indonesian.
- [ ] Question bank tersedia dan approved untuk locale/level/role yang diaktifkan.
- [ ] Rubric dan prompt memiliki semantic parity yang direview.
- [ ] Fallback menghasilkan bahasa yang benar.
- [ ] Fresh graduate dapat menggunakan pengalaman non-formal yang relevan.
- [ ] Experienced user mendapat tingkat kedalaman yang sesuai.
- [ ] Aksen/dialek tidak digunakan sebagai proxy kompetensi.
- [ ] Technical score tidak aktif tanpa rubric dan benchmark domain-specific.
- [ ] Release claim sesuai coverage yang benar-benar diuji.
