# Implementation Specification — Detail Teknis

Dokumen ini menerjemahkan PRD/Architecture menjadi spesifikasi yang bisa dipakai untuk memecah tiket implementasi. Ini **target design**, bukan klaim bahwa endpoint, tabel atau field berikut sudah ada di source. Sebelum implementasi, cocokkan dengan schema aktual agar tidak membuat kolom/route duplikat. Produk menggunakan `ui_locale` dan `interview_locale` terpisah; allowlist awal `id-ID`/`en-US`. AI `language` code (`id`/`en`) hanya dibentuk oleh BE adapter.

## 1. Konvensi API dan data

### 1.1 Response envelope

Gunakan envelope BE yang konsisten dengan bentuk saat ini:

```json
{
  "data": {},
  "meta": { "request_id": "..." }
}
```

Error:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request tidak valid.",
    "retryable": false,
    "details": {}
  },
  "request_id": "..."
}
```

### 1.2 Naming

- Database: `snake_case`.
- TypeScript domain properties: ikuti konvensi repo saat ini; mapping ke DB/API dibuat eksplisit.
- API JSON: pilih satu konvensi (`snake_case` tampak dominan di AI contract) dan konsisten per versi. Jangan mengubah response lama secara diam-diam.
- Semua time tersimpan UTC (`timestamptz`). FE format lokal.
- UUID untuk resource IDs jika itu standar schema yang sudah ada.

### 1.3 User ownership

Setiap user-owned entity memiliki `user_id` (atau owner relation yang setara), foreign key dan index. Query wajib menggabungkan resource id dengan authenticated owner ID.

## 2. Tabel minimum untuk personal learning

Sebelum membuat migration, periksa apakah schema existing sudah mempunyai padanan. Jika ada, extend yang ada; jangan buat tabel kedua.

### 2.1 `learning_paths`

| Column | Type (recommended) | Null | Notes |
|---|---|---:|---|
| `id` | UUID PK | No | ID path snapshot. |
| `user_id` | UUID FK user | No | Owner dari session BE. |
| `target_id` | UUID FK interview target | No | Path spesifik pada target. Nullable hanya jika produk menyetujui path lintas target. |
| `source_session_id` | UUID FK interview session | No | Sesi utama sumber path. |
| `source_report_id` | UUID FK report | No | Report final sumber rekomendasi. |
| `source_evaluation_ids` | JSONB UUID array | No | Evaluasi valid yang dipakai. Alternatif: join table jika query audit membutuhkannya. |
| `status` | text/enum | No | `active`, `superseded`, `failed`, `insufficient_data`. |
| `focus_dimensions` | JSONB | No | Dimensi yang benar-benar memiliki evidence. |
| `input_snapshot` | JSONB | No | Ringkasan agregasi yang dikirim ke AI; tidak perlu menyimpan transcript lengkap jika tidak dibutuhkan. |
| `modules_snapshot` | JSONB | No | Full authoritative output; test keys tetap server-side. |
| `answer_key_token` | text | Yes | Private AI grading token; jangan serialize ke API user. Pertimbangkan encrypted-at-rest jika threat model mewajibkan. |
| `source` | text | No | `llm_validated` atau `deterministic_fallback`. |
| `model_version` | text | Yes | Model manifest/version. |
| `prompt_version` | text | Yes | Prompt version. |
| `rubric_version` | text | No | Rubric sumber evaluasi. |
| `content_version` | text | Yes | Curated content version yang dipakai. |
| `created_at` | timestamptz | No | Immutable creation time. |
| `updated_at` | timestamptz | No | Update status saja; jangan mutate module snapshot. |

**Constraints/indexes**
- Index `(user_id, target_id, created_at desc)`.
- Index `(user_id, status)`.
- FK ke user/target/session/report dengan delete policy yang sesuai privacy retention.
- Active path policy: enforce satu active path per user+target, misalnya partial unique index jika DB migration system mendukung; atau transaction lock + unique constraint yang sepadan.
- Pastikan `source_session_id`, `source_report_id` dan setiap evaluation ID benar-benar milik `user_id` sebelum insert.

### 2.2 `learning_path_module_attempts`

| Column | Type (recommended) | Null | Notes |
|---|---|---:|---|
| `id` | UUID PK | No | Attempt ID. |
| `user_id` | UUID FK user | No | Owner denormalized untuk query scoping. |
| `learning_path_id` | UUID FK learning path | No | Parent snapshot. |
| `module_id` | text | No | ID module dari snapshot. |
| `attempt_no` | integer | No | Increment per user+path+module. |
| `status` | text/enum | No | `submitted`, `evaluated`, `insufficient_evidence`, `failed`. |
| `submission_snapshot` | JSONB | No | Jawaban yang benar-benar disubmit; tidak termasuk jawaban kunci. |
| `result_snapshot` | JSONB | Yes | Hasil resmi AI grader setelah validasi BE. |
| `score_percentage` | numeric(5,2) | Yes | Null jika tidak scoreable. |
| `passed` | boolean | Yes | Null jika status insufficient/failed. |
| `idempotency_key` | text | No | Header key hash/normalised. Jangan menyimpan credential. |
| `grader_version` | text | Yes | AI/model/prompt version. |
| `evaluated_at` | timestamptz | Yes | Saat hasil tervalidasi tersimpan. |
| `created_at` | timestamptz | No | Saat submission dibuat. |

**Constraints/indexes**
- Unique `(user_id, idempotency_key)` atau scope lebih sempit bila idempotency key dirancang per endpoint.
- Unique `(user_id, learning_path_id, module_id, attempt_no)`.
- Index `(user_id, learning_path_id, created_at desc)`.
- Validate `learning_path_id` owner sebelum insert.

### 2.3 Catatan JSON snapshots

JSON snapshot tidak berarti schema bebas. Validasi ketat dengan Zod sebelum insert dan saat dibaca. Simpan full server-side module item definitions untuk grading, sedangkan DTO FE dibentuk melalui mapper redaction. Tambahkan `schema_version` di snapshot agar perubahan format tidak merusak histori.

## 3. Learning path lifecycle

```text
NO_VALID_DATA
   │ valid evaluations reach threshold
   ▼
ELIGIBLE
   │ generate request accepted
   ▼
GENERATING
   ├── AI response valid ──► ACTIVE
   ├── AI failed ──────────► FAILED_RETRYABLE
   └── response invalid ──► FAILED_REVIEW

ACTIVE
   ├── new path created from newer report ──► SUPERSEDED
   └── user attempts module ────────────────► ACTIVE (attempt stored separately)
```

Saran status public API:
- `needs_interview_data`
- `generating`
- `ready`
- `generation_failed`
- `superseded`

Status internal storage boleh lebih eksplisit. Jangan menampilkan `failed` secara permanen jika retry otomatis/aksi manual masih tersedia.

### Generation idempotency

Bentuk idempotency key deterministic dari:
- user ID;
- target ID;
- source report ID atau source evaluation set hash;
- prompt/rubric generation policy version.

Jika request sama diulang, BE mengembalikan path yang sudah dibuat atau state generation yang sedang berjalan. Jangan membuat path identik baru setiap refresh browser.

## 4. Interview session lifecycle

Gunakan status existing jika sudah tersedia; di bawah ini definisi konseptual yang perlu dipetakan.

```text
CREATED → IN_PROGRESS → FINALIZING → COMPLETED
                    └─────────────→ ABANDONED
FINALIZING → EVALUATION_PENDING → REPORT_READY
                           └─────→ EVALUATION_FAILED (retryable)
```

Rules:
- Only `IN_PROGRESS` accepts new answer turns.
- Finalize request is idempotent.
- Once `FINALIZING`, transcript snapshot/version used for evaluation is frozen.
- A late client answer after finalization returns a conflict, not silent overwrite.
- AI timeout does not reverse the user session to `IN_PROGRESS`; use pending/retry state.
- `COMPLETED` and `REPORT_READY` semantics must not be conflated if evaluation is asynchronous.

If current DB uses different status strings, map these semantics into existing values instead of renaming without migration.

## 5. Auth routing truth table

| `GET /me` | `onboarding_done` | FE state | Guest routes | Onboarding | Core app |
|---|---:|---|---|---|---|
| pending | n/a | loading | spinner | spinner | spinner |
| 401 | n/a | guest | show login | redirect login | redirect login |
| 5xx/network | n/a | unavailable | retry/error | retry/error | retry/error |
| 200 | false | auth-incomplete | redirect onboarding | allow | redirect onboarding |
| 200 | true | app-ready | redirect dashboard | redirect dashboard | allow |

The backend repeats the relevant authorization decision on every private request.

## 6. Onboarding contract

Minimum required fields already seen in BE service appear to be candidate category and experience level. Preserve these required fields unless user research says otherwise.

Recommended patch/complete semantics:
- `PATCH /api/v1/onboarding` stores partial profile fields.
- Completion endpoint or `complete=true` sets `onboarding_completed_at` only after required fields validated.
- Consent is stored separately with purpose/version/timestamp; don't infer consent from onboarding completion.
- Completing onboarding must use transaction if profile + consent + audit need atomic consistency.
- Subsequent profile edits do not reset onboarding completion unless product policy explicitly does so.

## 7. FE route guard pseudocode

Conceptual only; adapt to project’s React Router patterns.

```ts
function GuestOnly({ children }) {
  const auth = useAuth();
  if (auth.status === "loading") return <Loading />;
  if (auth.status === "unavailable") return <SessionUnavailable retry={auth.reload} />;
  if (auth.status === "authenticated") {
    return <Navigate to={auth.me.routing.next_step === "onboarding" ? "/onboarding" : "/beranda"} replace />;
  }
  return children;
}

function OnboardingOnly({ children }) {
  const auth = useAuth();
  if (auth.status === "loading") return <Loading />;
  if (auth.status === "unavailable") return <SessionUnavailable retry={auth.reload} />;
  if (auth.status === "guest") return <Navigate to="/login" replace />;
  if (auth.me.routing.next_step !== "onboarding") return <Navigate to="/beranda" replace />;
  return children;
}
```

The code above is illustrative. Do not copy without aligning actual auth status union and routing state in the repo.

## 8. BE middleware pseudocode

```ts
const requireAuth = async (c, next) => {
  let session;
  try {
    session = await auth.api.getSession({ headers: c.req.raw.headers });
  } catch (error) {
    // Log safe metadata + request_id; do not misclassify DB outage as guest.
    throw new AppError("AUTH_DEPENDENCY_UNAVAILABLE", 503, "Session service unavailable.");
  }

  if (!session) throw new AppError("UNAUTHORIZED", 401, "Authentication is required.");
  c.set("authUser", normalizeSafeSession(session));
  await next();
};

const requireOnboardingComplete = async (c, next) => {
  const user = c.get("authUser");
  if (!user) throw new AppError("UNAUTHORIZED", 401, "Authentication is required.");
  const state = await getRoutingState(user.id);
  if (!state.onboarding_done) {
    throw new AppError("ONBOARDING_REQUIRED", 403, "Complete onboarding first.");
  }
  await next();
};
```

Adapt to app error types/observability and avoid returning raw exception messages.

## 9. AI service configuration policy

### Production must reject

- `INTERNAL_API_KEY` empty/whitespace;
- provider `mock` unless explicitly allowed for an isolated non-production test deployment;
- fallback signing secret in use;
- missing LLM provider credential when provider requires it;
- weak/known dev secret.

### Recommended behavior

- Startup validation for settings that are mandatory in production.
- `/health` may indicate liveness; separate readiness check confirms DB/provider/key configuration.
- Internal auth rejects missing/wrong key with 401.
- Request max body and transcript length set to reasonable limits.
- AI outbound calls have timeout and bounded retry.

## 10. Admin/content implementation choice

Pilih satu model aktif:

### Option A — Content-as-code (recommended MVP)

- Curated materials remain in `src/content/learning`.
- Each lesson has metadata/tags/version.
- Review occurs through code review/PR.
- Admin UI manages rubric/model versions and health/audit, not lesson bodies.
- Remove/deprecate admin CRUD for legacy `learning_units/learning_lessons` after usage audit.

**Use when:** small team, content updates infrequent, need strong review.

### Option B — DB-backed content admin

- Migrate active package into published content tables.
- FE reads only published version via BE.
- Admin edits drafts; reviewer publishes new version.
- Existing TypeScript files become seed/source/migration, not second active source.

**Use when:** non-engineers need frequent content updates.

**Never run both as active sources.** Do not build generic CMS; a simple draft/publish table + editor form is enough if option B is chosen.

## 11. First set of engineering tickets

### Ticket A — Fix auth error semantics
- Target files: `BE/src/middleware/auth.ts`, app error mapping, middleware tests.
- Acceptance: null session → 401; thrown session dependency → 503; `authUser` only set on valid session.

### Ticket B — Add onboarding route gates
- Target files: `BE/src/middleware/guards.ts`, route module mounts, `FE/src/auth/guards.tsx`, `FE/src/App.tsx`.
- Acceptance: route truth table tests pass; `/onboarding` denies completed users; core APIs deny incomplete users.

### Ticket C — Remove browser password UI
- Target files: `FE/src/pages/auth/FormAuth.tsx`, `FE/src/auth/AuthProvider.tsx`, BE `src/config/auth.ts` (after migration decision).
- Acceptance: only Google button; `/register` alias; no password API used from FE.

### Ticket D — Secure AI internal auth
- Target files: AI `app/api/deps.py`, config validation, BE env validation.
- Acceptance: empty key cannot authorize requests in production; production config cannot use dev signing secret/mock unintentionally.

### Ticket E — Add AI client contract for coaching
- Target: BE AI client and report service.
- Acceptance: review/summary/instructor Zod parity tests; persisted artifacts reference source attempt/session.

### Ticket F — Personal path persistence
- Target: BE learning schema/migration/service/routes; AI client; FE learning screen.
- Acceptance: no valid evaluations → no personal path generation; eligible → server snapshot redacted; content links validated.

### Ticket G — Test grading
- Target: BE learning routes/service, AI client, FE module screen.
- Acceptance: client sends submissions only; BE loads item snapshot; insufficient evidence separate; idempotent.

## 12. Manual staging verification script

1. Create clean staging Google account.
2. Sign in and inspect `GET /api/v1/me` response; confirm session is server cookie.
3. Refresh browser; ensure session remains.
4. Open `/onboarding`; complete required fields and consent.
5. Open `/onboarding` again; confirm redirect `/beranda`.
6. Sign out; call `/api/v1/me`; expect 401.
7. Sign in as User A; create target/session/report.
8. Sign in as User B; try User A report/path/session IDs; expect denial without data leak.
9. Finish one valid interview; verify score references evidence quotes.
10. Try learning path before valid threshold; expect `needs_interview_data`.
11. Complete enough valid answers; generate personal path; inspect source provenance.
12. Inspect FE network response; confirm no answer key/token.
13. Submit module test; tamper with item ID/threshold/answer key; BE rejects tampering.
14. Retry same idempotency key; expect same result and no duplicate attempt.
15. Review progress; ensure no chart/trend until sufficient comparable data.
16. Test AI missing/wrong internal key; expect 401.
17. Test AI staging provider failure; confirm user session/report data remains recoverable.
