# Architecture & Engineering Design — InCarrier

Status: Proposed target architecture berdasarkan kondisi source saat audit.


## 0. Unified workspace layout (IDNFEST)

Ketiga aplikasi diletakkan dalam satu workspace untuk memberi coding agent konteks lintas sistem:

```text
IDNFEST/
  FE/   # React/Vite/TypeScript application
  BE/   # Hono/TypeScript/Drizzle/Better Auth application
  AI/   # FastAPI/Python internal AI service
  docs/ # product and engineering contracts
```

Ini hanya penyatuan workspace, bukan penyatuan runtime. Ketiga aplikasi tetap memiliki dependency, configuration, tests, deployment dan batas tanggung jawab masing-masing. FE berkomunikasi dengan BE; BE berkomunikasi dengan AI. Jangan membuat FE memanggil AI langsung. Baca `SOURCE_MANIFEST.md` di root untuk detail snapshot dan file yang dikecualikan.

## 1. Arsitektur target

```text
Browser (React + TypeScript)
        │ HTTPS + HttpOnly session cookie
        ▼
Hono Backend (auth + policy + domain + persistence + orchestration)
        │                         │
        │ PostgreSQL              │ private HTTP + internal API key
        ▼                         ▼
Application Database        FastAPI AI Service (stateless)
                            ├── interview question generation
                            ├── evidence extraction / final evaluation
                            ├── coaching review / summary / instructor
                            ├── realtime provisional assessment
                            ├── learning path generation / test grading
                            └── tracking analysis
```

### Kepemilikan tanggung jawab

| Komponen | Pemilik tanggung jawab | Bukan tanggung jawabnya |
|---|---|---|
| FE | Rendering, local interaction, route UX, optimistic state yang aman, form validation UX. | Otorisasi, scoring resmi, answer key, keputusan kepemilikan record, panggil AI langsung. |
| BE Hono | Auth/session, permission, database, owner scoping, business rules, orchestrate AI, persist result, versioning, idempotency, audit. | Mengarang evaluasi atau menyimpan secret di FE. |
| AI FastAPI | Analisis/generasi stateless sesuai schema; evidence/feedback/test. | User authentication, ownership, database user, final business authorization, akses browser. |
| PostgreSQL | Sumber kebenaran data. | Menyimpan state sementara UI. |

**Prinsip penting:** FE boleh menyembunyikan tombol, tetapi BE tetap wajib menolak akses. AI response belum menjadi data resmi sebelum divalidasi dan dipersist oleh BE.

## 2. Struktur folder target yang disarankan

Pertahankan bentuk repository sekarang. Hindari pindah folder besar-besaran sebelum perilaku stabil.

### FE

```text
src/
  app/
    App.tsx
    routes.tsx
    providers.tsx
  auth/
    AuthProvider.tsx
    guards.tsx
    auth.types.ts
  components/
    layout/
    ui/
    feedback/
  features/
    targets/
      api.ts
      types.ts
      components/
      pages/
    interview/
      api.ts
      types.ts
      components/
      pages/
    reports/
    learning/
    progress/
    account/
    privacy/
    help/
  lib/
    api-client.ts
    errors.ts
    route-state.ts
  pages/                 # hanya jika belum migrasi ke feature folders
```

Tidak harus langsung memindahkan semua file. Struktur di atas adalah arah jangka pendek; jangan melakukan folder migration terpisah dari perubahan feature karena meningkatkan risiko tanpa user value.

### BE

```text
src/
  config/                # env, database, Better Auth
  middleware/            # request id, auth, onboarding, role, rate limit
  modules/
    identity/
    consent/
    interview-targets/
    interview/
    reports/
    learning/
    progress/
    settings/
    privacy/
    help/                # optional bila perlu API
    admin/
  services/
    ai/
      ai-client.ts
      schemas/
      retry.ts
    routing-state.ts
    activity.ts
  content/
    learning/            # curated, versioned content pack
  db/
    schema/
    migrations/
  lib/
  observability/
```

### AI service

Pertahankan FastAPI app dan router yang ada. Rapikan hanya jika ada duplikasi aktual.

```text
app/
  api/routes/            # public-to-BE internal routes
  schemas/               # pydantic contracts
  services/              # stateless analysis/generation
  core/                  # settings, security, llm provider
  tests/
```

## 3. Product domain model

### Entity yang tetap utama

- `user` dan Better Auth `session/account`.
- `user_profile` dan consent/preferences.
- `interview_target`.
- `interview_session`.
- `interview_turn`.
- `answer_attempt` (jika skema sekarang menggunakan nama lain, pertahankan canonical existing entity).
- `evaluation`.
- `report`.
- content library lesson/activity.
- learning path snapshot dan module attempt.
- audit/idempotency events.

### Relationship

```text
User
 ├── Profile / Consents / Settings
 ├── InterviewTarget
 │    └── InterviewSession (context snapshot)
 │         ├── InterviewTurn
 │         │    └── AnswerAttempt
 │         │         └── Evaluation (0..1 official per attempt/version)
 │         └── Report (0..1 finalized)
 └── LearningPath (linked to target + source report/evaluations)
      └── ModuleAttempt (0..n)
```

Jangan menggandakan `evaluation` menjadi beberapa sumber skor. `review`, `summary`, `instructor` adalah derived artifacts yang merujuk ke evaluation/attempt, bukan root score record.

## 4. Sumber kebenaran dan score-of-record

### Canonical final evaluation

Sesuai integrasi yang ditemukan, pertahankan jalur evidence extraction yang sekarang sudah terhubung dari BE sebagai jalur scoring resmi sampai kontrak final disepakati.

- Setiap request punya `request_id`, `session_id`, `turn_id`, `attempt_id`.
- Transcript disnapshot dengan version.
- Request mencatat rubric version dan model manifest version.
- Response divalidasi oleh Zod.
- Response dipersist dengan status `COMPLETED | INSUFFICIENT_EVIDENCE | PARTIAL`.
- Retry tidak membuat duplikasi evaluation; gunakan idempotency/request key dan unique constraint sesuai lifecycle.

Review/summary/instructor dapat menambahkan explanation artifacts tetapi tidak boleh overwrite official score. Realtime assessment adalah provisional. Hasil dari learning test terpisah dari score interview; keduanya tidak boleh digabungkan menjadi skor keseluruhan kandidat tanpa metodologi eksplisit.

## 5. Learning architecture — tiga lapisan yang tidak boleh dicampur

### A. Curated content library

Sumber: paket konten saat ini di `src/content/learning`.

Tanggung jawab:
- Materi universal yang ditulis/review manusia.
- Definisi lesson, activity, contoh, metadata, content version.
- Tag dimensi, skill, level, locale dan target role bila relevan.

Materi dapat versioned/statis. Perubahan materi harus menghasilkan `content_version` baru. Jangan menyimpan jawaban atau progress user di content files.

### B. Personalized learning path

Sumber: AI generator + input agregat dari BE.

Tanggung jawab:
- Menentukan prioritas 1–3 fokus dari evaluasi aktual.
- Memilih materi pustaka yang relevan.
- Membuat objective/tips/test contextual.
- Menyimpan alasan dan source provenance.

Path adalah immutable snapshot saat dibuat. Jika ada evaluasi baru, hasilkan versi path baru atau tandai path sebelumnya `superseded`; jangan mengubah riwayat seolah rekomendasi lama sama dengan rekomendasi baru.

### C. Module test attempts

Sumber: submission real dari user dan grader.

Tanggung jawab:
- Menyimpan jawaban user.
- Menyimpan status item, nilai dan feedback.
- Melacak attempt ulang.
- Memisahkan insufficient evidence dari incorrect.

## 6. Algoritma personal learning path

### 6.1 Eligibility gate

Sebelum panggil AI, BE harus memenuhi:

```text
completed session exists
AND final report/evaluations exist
AND valid_evaluated_answers >= configurable_minimum (baseline 2)
AND all source rows belong to authenticated user
AND source evaluations are final and not superseded/invalid
```

Jika gagal:
- return `status: needs_interview_data` atau `insufficient_data`;
- return `reason` yang bisa ditampilkan UI;
- jangan panggil AI generator;
- tetap tampilkan pustaka umum.

### 6.2 Data extraction

1. Query completed session + final evaluations untuk target aktif.
2. Exclude pending, failed, cancelled, deleted, partial atau insufficient evidence.
3. Ambil `dimension_scores` yang punya nilai numerik valid dan rubric compatible.
4. Ambil mistake codes dari evaluasi yang valid.
5. Normalisasi ke rentang 0–100 sesuai rubric (jangan mengasumsikan skala jika kontrak evaluator berbeda).
6. Hitung median per dimensi dan jumlah observasi.
7. Hitung recurring mistake hanya bila muncul pada minimal dua attempt berbeda.
8. Kaitkan setiap data ke `attempt_id/evaluation_id`.

### 6.3 Ranking fokus (rekomendasi baseline)

Gunakan score ranking sederhana dan dapat dijelaskan, bukan model rekomendasi baru.

```text
need_score(dimension) =
    score_gap_weight * (100 - median_dimension_score)
  + recurrence_weight * normalized_recurring_mistake_count
  + role_relevance_weight * role_relevance
```

- Nilai bobot adalah config yang perlu diuji; jangan hard-code sebagai klaim ilmiah.
- Jika role relevance belum memiliki taxonomy yang valid, gunakan bobot 0 atau abaikan faktor tersebut.
- Ranking hanya mencakup dimensi yang memiliki evidence.
- Hindari menghitung missing dimension sebagai 0.
- Pilih maksimal tiga dimensi dengan skor kebutuhan tertinggi.

### 6.4 AI generation contract

Request dibangun oleh BE dari data yang sudah divalidasi. AI payload yang ada menerima antara lain `target_role`, `experience_level`, `language`, `weak_dimensions`, `dimension_scores`, `recurring_mistakes`, `max_modules`, `questions_per_module`, `include_test_types`, `redact_answer_keys`.

Sebelum integrasi:
- Cocokkan nama dan format dimensi dengan rubric BE. AI learning path saat ini memakai string fleksibel; mapping harus eksplisit.
- Jangan mengirim PII yang tidak dibutuhkan.
- Minta `redact_answer_keys=true`.
- Catat data provenance di BE (AI request schema saat ini tidak membuktikan provenance).
- Jangan kirim ID pribadi/session ke AI kecuali benar-benar diperlukan. `user_id` opsional pada schema AI bukan bukti otorisasi.

Response:
- Validasi `path_id`, modules, item IDs, target_dimension, threshold dan metadata.
- Pastikan semua fokus sesuai input/allowlist dimensi.
- Simpan full snapshot termasuk fields yang disembunyikan dari FE serta `answer_key_token` secara privat.
- Bila response invalid, jangan tampilkan seolah sukses.

### 6.5 Mapping ke curated material

AI harus memilih lesson key yang berasal dari daftar valid BE, bukan menciptakan URL/lesson key bebas. Tambahkan metadata/tag ke konten kurasi, misalnya:

```ts
{
  lessonKey: "interview-basics-l01",
  dimensions: ["situation", "task"],
  skills: ["answer_structure", "context_setting"],
  levels: ["entry", "junior"],
  locale: "id"
}
```

Nama di atas contoh metadata, bukan klaim bahwa semua field sudah ada. BE memvalidasi key yang direferensikan AI terhadap content registry.

### 6.6 Test grading

- FE mengirim item ID dan submission saja.
- BE mengambil item definitions dan answer key/token dari snapshot server.
- BE memanggil `grade-test`.
- BE menyimpan per-item grade dan aggregate.
- `INSUFFICIENT_EVIDENCE` tidak otomatis dianggap `INCORRECT`.
- Aggregate `score_percentage` hanya tampil jika grader contract menyatakan result bisa dinilai; jika ada item yang insufficient, tampilkan status campuran dan denominator dengan jelas.
- Threshold diambil dari snapshot module dan dikirim BE; bukan dari client.

### 6.7 Path refresh

Jangan generate path setiap kali halaman dibuka. Generate:
- ketika path belum ada dan data cukup;
- atas permintaan eksplisit user setelah report baru;
- ketika policy menganggap data baru cukup mengubah prioritas.

Gunakan unique active path policy per user+target (atau path version). Cache idempotency request untuk mencegah double generation akibat refresh.

## 7. AI integration map

| Fitur AI | Momen panggil | Input sumber | Output dipakai sebagai |
|---|---|---|---|
| Next question | Saat butuh pertanyaan berikutnya | Target snapshot + conversation history dari DB | Pertanyaan turn berikutnya |
| Evidence extraction | Setelah jawaban/finalisasi sesuai lifecycle | Transcript final + question + rubric context | Evaluasi resmi dan evidence |
| Review | Setelah report / on-demand | Transcript dan evaluasi tersimpan | Review terstruktur; bukan score baru |
| Summary | Setelah sesi complete | Sesi/turns aktual | Ringkasan |
| Instructor | Pada detail jawaban / action user | Attempt transcript + source question/evaluation | Kesalahan dan coaching |
| Realtime | Saat live session bila UX siap | Potongan transcript aktual | Cue sementara, jangan score-of-record |
| Learning path generate | Setelah eligibility gate | Aggregated evaluations + target role | Path snapshot |
| Grade test | Submit module test | Server-side module snapshot + actual submission | Grade result |
| Tracking | Saat progress view/refresh terkontrol | Timeline score/attempt yang valid | Interpretasi tren, disimpan/cached |

Hindari memanggil semua endpoint setiap load halaman. Persist/cache derived artifacts dengan version dan expiry sesuai kebutuhan, bukan memicu LLM berkali-kali.

## 8. BE API surface yang direkomendasikan

Pertahankan route yang sudah ada bila kontraknya sehat; jangan ganti semua endpoint hanya demi konsistensi nama.

| Domain | Existing / proposed endpoint | Catatan |
|---|---|---|
| Identity | `GET /api/v1/me` | Sumber kebenaran auth + routing. |
| Onboarding | Existing `/api/v1/onboarding` routes | Pastikan state transition atomik. |
| Targets | Existing `/api/v1/interview-targets` | Owner scoping mandatory. |
| Interview | Existing `/api/v1/interview/*` | Session/turn/attempt lifecycle. |
| Reports | Existing report routes | Hasil hanya dari persisted evaluation. |
| Coaching | Proposed `GET /api/v1/reports/:id/review`, `.../summary`, `.../answers/:attemptId/instructor` | Bisa juga digabung ke report response jika tidak perlu on-demand. |
| Learning | Keep `/api/v1/learning/path` but change contract to personal path overview; expose library separately. | Hindari `/world` sebagai model personal path. |
| Path module | Proposed `GET /api/v1/learning/paths/:pathId/modules/:moduleId`, `POST .../attempts` | Server loads test snapshot. |
| Progress | Existing `/api/v1/progress/*` | Aggregated data from DB; AI summary optional. |
| Settings/privacy | Existing modules | Keep, audit state persistence. |
| Help | Public FAQ static page; API only if support request submission is genuinely required. | No ticketing system by default. |
| Admin | Existing `/api/v1/admin/*` | Rewire to active content governance; restrict legacy. |

## 9. Transaksi, idempotency, retry

### Write operation patterns

- Create session: transaction target snapshot + session + initial state.
- Save answer: unique `(session_id, turn_id, attempt_no)` or equivalent; validate session owner/status.
- Finalize session: lock/transition state once; duplicate finalize returns existing result.
- Generate report: `request_id`/idempotency key + unique final report lifecycle.
- Submit learning attempt: unique idempotency key scoped to user/path/module.

### AI retries

- Retry only transient network/timeouts/5xx with bounded backoff.
- Do not retry 4xx validation errors automatically.
- Do not retry non-idempotent operations without deduplication key.
- Preserve request and response metadata without logging personal transcript.
- A failed AI generation must not lose the user session/result.

## 10. Authorization and ownership

Every DB lookup by user-owned resource must scope both resource ID and authenticated `user_id`:

```ts
where(and(
  eq(interviewSessions.id, sessionId),
  eq(interviewSessions.userId, authUser.id)
))
```

Never accept `user_id` as a trusted client filter. Admin/editor scopes are explicit role authorization; a route being hidden from navigation is not access control.

## 11. FE page slicing and state architecture

Each feature page is composed of:

- `page`: query orchestration + route params only;
- `components`: presentation and interaction;
- `api`: typed BE calls;
- `types`: request/response models;
- `state`: local UI state only, server state from API/cache strategy already in project.

Required states per page:
- `loading`
- `empty`
- `ready`
- `submitting`
- `pending` (where async AI work exists)
- `partial` (if report can be partially available)
- `insufficient_evidence`
- `error/retry`

Do not let FE recalculate official score or progress. Display values as returned by BE and include explanatory copy for confidence/provenance.

## 12. Legacy cleanup policy

- Keep old tables until a usage audit proves no live data path depends on them.
- Add metrics/logs around legacy endpoints first.
- Mark API routes deprecated and stop FE use.
- Migrate any required content/bookmarks/progress with explicit mapping.
- Remove route + schema only in a separately reviewed migration after backup and production verification.
- Do not delete RIASEC/career tables just because they are outside the current core product; archive or deprecate intentionally.

## 13. Avoiding over-engineering

Do not introduce unless a concrete acceptance criterion requires it:

- event bus / Kafka;
- CQRS read models;
- generic workflow engine;
- generic CMS/page builder;
- new recommendation microservice;
- generalized plugin system;
- arbitrary rules DSL;
- multi-agent orchestrator;
- complex state machine framework.

Use normal services, transactions, typed schemas, two focused tables and clear statuses first.


## 10. Product locale contract

PRD v1.1 menetapkan dua locale rilis awal: `id-ID` dan `en-US`. Pisahkan: `ui_locale` (preferensi bahasa antarmuka user) dan `interview_locale` (bahasa pertanyaan, transcript, coaching, report, dan Learning Path pada target/sesi).

BE harus menolak locale di luar allowlist dan mengubahnya ke field `language` AI hanya di adapter boundary (`id-ID` → `id`, `en-US` → `en`). AI adapter saat audit memetakan semua non-`en` ke Indonesia; perilaku tersebut harus diperketat agar locale unsupported tidak silently fallback.

Keberadaan field `language` generik pada Pydantic schema bukan bukti dukungan semua bahasa. Question bank, rubric descriptors, prompt, fallback, glossary dan test dataset harus tersedia serta approved untuk locale/experience level yang dirilis. Baca `PRODUCT_SPEC.md` untuk release gates.
