# AI Integration Audit — INKARIER (BE ↔ AI)

Tanggal Audit: 2026-12-25  
Scope: Phase 2 — Audit integrasi `incarrier-be` dengan `Incarrier-AI-IDNFEST` tanpa mengubah source code, schema, atau konfigurasi.

---

## 1. Ringkasan Kondisi Aktual Integrasi BE ↔ AI

AI service (`Incarrier-AI-IDNFEST`, Python + FastAPI) **sudah mengimplementasikan seluruh endpoint inti dan fitur lanjutan**:
1. **Router `/internal/v1/*`** ([hono_v1.py](file:///E:/IDNFEST/Incarrier-AI-IDNFEST/app/api/routes/hono_v1.py)):
   - `POST /internal/v1/evidence-extractions`
   - `POST /internal/v1/interview/next-question`
   - `POST /internal/v1/interview/reports`
2. **Router `/internal/ai/v1/*`** ([evidence.py](file:///E:/IDNFEST/Incarrier-AI-IDNFEST/app/api/routes/evidence.py), [interview.py](file:///E:/IDNFEST/Incarrier-AI-IDNFEST/app/api/routes/interview.py), [ai_features.py](file:///E:/IDNFEST/Incarrier-AI-IDNFEST/app/api/routes/ai_features.py)):
   - `POST /internal/ai/v1/evidence/extract`
   - `POST /internal/ai/v1/interview/evaluate`
   - `POST /internal/ai/v1/coaching/review`
   - `POST /internal/ai/v1/coaching/summary`
   - `POST /internal/ai/v1/coaching/instructor`
   - `POST /internal/ai/v1/tracking/analyze`
   - `POST /internal/ai/v1/assessment/realtime`
   - `WS /internal/ai/v1/assessment/realtime/ws`
   - `POST /internal/ai/v1/learning-path/generate`
   - `POST /internal/ai/v1/learning-path/grade-test`
3. **Health**: `GET /health` ([main.py](file:///E:/IDNFEST/Incarrier-AI-IDNFEST/app/main.py#L90-L93)).

Di sisi BE (`incarrier-be`), [ai-service.client.ts](file:///E:/IDNFEST/incarrier-be/src/services/ai-service.client.ts) baru terhubung ke **3 endpoint** di `/internal/v1/*` (`evidence-extractions`, `interview/next-question`, `interview/reports`), menyimpan **1 dead client** (`generateQuestionsWithAi` ke `/internal/v1/interview/questions`), dan **belum memiliki adapter** untuk fitur AI di `/internal/ai/v1/*` (terutama Personalized Learning Path).

---

## 2. Kategorisasi Gap Integrasi

### A. AI Sudah Tersedia dan BE Sudah Terhubung
1. **Evidence Extraction** (`POST /internal/v1/evidence-extractions`)
   - BE caller: `evaluateEvidenceWithAi()` di [ai-service.client.ts](file:///E:/IDNFEST/incarrier-be/src/services/ai-service.client.ts#L455-L471), dipanggil oleh `submitAttemptForEvaluation` & `retryAttemptEvaluation` di [service.ts](file:///E:/IDNFEST/incarrier-be/src/modules/interview/service.ts#L1353).
   - Catatan penting: BE menggunakan `buildAiValidatedEvaluationRecord()` ([service.ts](file:///E:/IDNFEST/incarrier-be/src/modules/interview/service.ts#L162-L207)) yang mengambil `overall_score` dan `dimension_scores` dari AI setelah memverifikasi kutipan lewat `verifyEvidenceExtraction()`. Modul [deterministic-scorer.ts](file:///E:/IDNFEST/incarrier-be/src/services/deterministic-scorer.ts#L77) tidak dipanggil oleh route/service aktif (hanya di-test di `unit.test.ts`).
2. **Adaptive Next Question** (`POST /internal/v1/interview/next-question`)
   - BE caller: `generateNextQuestionWithAi()` di [ai-service.client.ts](file:///E:/IDNFEST/incarrier-be/src/services/ai-service.client.ts#L478-L491), dipanggil oleh `generateNextAdaptiveQuestion()` di [service.ts](file:///E:/IDNFEST/incarrier-be/src/modules/interview/service.ts#L763).
   - Status kontrak di komentar BE masih tertulis *"Proposed contract... Must be confirmed and implemented by the AI/ML team"*, padahal AI sudah mengimplementasikannya di [hono_v1.py](file:///E:/IDNFEST/Incarrier-AI-IDNFEST/app/api/routes/hono_v1.py#L71-L97).
3. **Interview Session Reports** (`POST /internal/v1/interview/reports`)
   - BE caller: `generateSessionReportWithAi()` di [ai-service.client.ts](file:///E:/IDNFEST/incarrier-be/src/services/ai-service.client.ts#L517-L532), dipanggil oleh `requestSessionReportEvaluation()` di [service.ts](file:///E:/IDNFEST/incarrier-be/src/modules/interview/service.ts#L1803).
   - Komentar BE juga masih menyebut *"Proposed contract"*, padahal sudah tersedia di [hono_v1.py](file:///E:/IDNFEST/Incarrier-AI-IDNFEST/app/api/routes/hono_v1.py#L101-L124).

### B. AI Sudah Tersedia Tetapi BE Belum Terhubung
1. **Personalized Learning Path Generate** (`POST /internal/ai/v1/learning-path/generate`) — [ai_features.py](file:///E:/IDNFEST/Incarrier-AI-IDNFEST/app/api/routes/ai_features.py#L356-L377).
2. **Personalized Learning Path Grade Test** (`POST /internal/ai/v1/learning-path/grade-test`) — [ai_features.py](file:///E:/IDNFEST/Incarrier-AI-IDNFEST/app/api/routes/ai_features.py#L380-L409).
3. **Coaching Review / Summary / Instructor** (`POST /internal/ai/v1/coaching/{review,summary,instructor}`) — [ai_features.py](file:///E:/IDNFEST/Incarrier-AI-IDNFEST/app/api/routes/ai_features.py#L114-L205).
4. **Tracking Analysis** (`POST /internal/ai/v1/tracking/analyze`) — [ai_features.py](file:///E:/IDNFEST/Incarrier-AI-IDNFEST/app/api/routes/ai_features.py#L208-L228).
5. **Realtime Assessment (HTTP & WebSocket)** (`POST /internal/ai/v1/assessment/realtime` & `WS /internal/ai/v1/assessment/realtime/ws`) — [ai_features.py](file:///E:/IDNFEST/Incarrier-AI-IDNFEST/app/api/routes/ai_features.py#L231-L353).
6. *Internal AI Core v1*: `POST /internal/ai/v1/evidence/extract` dan `POST /internal/ai/v1/interview/evaluate` — tidak perlu dipanggil BE karena sudah dibungkus oleh `/internal/v1/evidence-extractions`.

### C. BE Memanggil Endpoint yang Tidak Tersedia di AI (Dead Client)
- `generateQuestionsWithAi()` di [ai-service.client.ts](file:///E:/IDNFEST/incarrier-be/src/services/ai-service.client.ts#L497-L511) memanggil `POST /internal/v1/interview/questions`, namun endpoint tersebut **tidak ada** di AI service (`hono_v1.py`). Tidak ditemukan caller aktif di `src/modules/*`.

### D. Ketidaksesuaian Kontrak & Risiko Teknis Lintas Layanan
1. **Enum `experience_level` Berbeda antara BE DB dan AI Schema**:
   - BE DB (`experienceLevelEnum` di [enums.ts](file:///E:/IDNFEST/incarrier-be/src/db/schema/enums.ts#L18-L23)): `"none" | "beginner" | "intermediate" | "advanced"`.
   - AI `LearningPathGenerateRequest` ([learning_path.py](file:///E:/IDNFEST/Incarrier-AI-IDNFEST/app/schemas/learning_path.py#L18)): `"entry" | "junior" | "intermediate" | "senior"`.
   - Dampak: Saat BE mengintegrasikan Learning Path, BE **wajib** melakukan mapping eksplisit (`none/beginner -> entry/junior`, `advanced -> senior`) agar tidak ditolak `422 VALIDATION_ERROR` oleh AI.
2. **Format Bahasa `locale` vs `language`**:
   - BE menyimpan BCP-47 (`"id-ID"`, `"en-US"`), sedangkan endpoint `/internal/ai/v1/*` menggunakan `language` (`"id"`, `"en"`). Adapter BE baru perlu menormalisasi `id-ID -> id`, `en-US -> en`.
3. **Timeout Mismatch & Retry Duplicate Risk**:
   - BE default `AI_SERVICE_TIMEOUT_MS` = `30000` (30s) dengan `AI_SERVICE_MAX_RETRIES` = `2` ([env.ts](file:///E:/IDNFEST/incarrier-be/src/config/env.ts#L28-L30)).
   - AI `.env.example` menyetel `LLM_TIMEOUT_SECONDS=45` ([.env.example](file:///E:/IDNFEST/Incarrier-AI-IDNFEST/.env.example#L10)), sementara default `config.py` = `30.0`. Jika AI memakai timeout 45s, BE dapat timeout lebih dulu di 30s lalu melakukan retry.
   - AI hanya menerapkan `Idempotency-Key` cache (in-memory `_BoundedIdempotencyCache`) pada `POST /internal/v1/interview/next-question` ([hono_v1.py](file:///E:/IDNFEST/Incarrier-AI-IDNFEST/app/api/routes/hono_v1.py#L87-L91)), tidak pada `/evidence-extractions` maupun `/interview/reports`. Selain itu, `requestSessionReportEvaluation` di BE membuat `idempotencyKey` baru per call (`report-${session.id}-${context.requestId}`).
4. **Strictness `parent_turn_id`**:
   - BE `aiNextQuestionItemSchema` mewajibkan `parent_turn_id` berformat UUID (`z.string().uuid().nullable().optional()`), sedangkan AI `HonoNextQuestionItem` hanya mendefinisikan `str | None`. (Mitigasi saat ini: AI `hono_adapter.py` memiliki helper `_is_valid_uuid`).
5. **Keamanan Auth Internal AI**:
   - AI `verify_internal_api_key` ([deps.py](file:///E:/IDNFEST/Incarrier-AI-IDNFEST/app/api/deps.py#L36-L59)) menerima `X-Internal-API-Key` maupun `Authorization: Bearer <key>` (kompatibel dengan header `Authorization: Bearer` dari BE).
   - Namun, jika `INTERNAL_API_KEY` kosong di AI, `is_valid_internal_api_key` mengembalikan `True` (auth mati total).
   - WebSocket `/internal/ai/v1/assessment/realtime/ws` menerima `api_key` via query param ([ai_features.py](file:///E:/IDNFEST/Incarrier-AI-IDNFEST/app/api/routes/ai_features.py#L92-L100)), yang berisiko tercatat di access log jika dipakai.

### E. Belum Dapat Diverifikasi Secara Runtime
- Eksekusi `pytest` pada AI service gagal dijalankan di environment ini karena `python -m pytest` melaporkan `No module named pytest` (virtualenv/dependency Python belum terpasang di Python global).
- Pengujian live HTTP BE ↔ AI belum dijalankan pada tahap audit ini.

---

## 3. Ringkasan Perubahan yang Diperlukan (BE vs AI)

- **Diperlukan pada BE (`incarrier-be`)**:
  1. Hapus dead client `generateQuestionsWithAi()` dan perbarui status komentar kontrak `/internal/v1/*`.
  2. Tambah typed adapter + Zod schema untuk `/internal/ai/v1/learning-path/generate` dan `/internal/ai/v1/learning-path/grade-test` (termasuk mapping `experience_level` & `locale -> language`), serta tabel snapshot `learning_paths` & `learning_path_module_attempts`.
  3. Tambah adapter untuk `/internal/ai/v1/coaching/*`, `/tracking/analyze`, dan `/assessment/realtime` sesuai prioritas produk.
  4. Selaraskan `AI_SERVICE_TIMEOUT_MS` (mis. > `LLM_TIMEOUT_SECONDS` AI) dan pastikan `idempotencyKey` stabil saat retry report.
- **Diperlukan pada AI (`Incarrier-AI-IDNFEST`) — Hanya Jika Terbukti Perlu**:
  1. *Opsional/Security hardening*: Pastikan production startup AI fail-closed jika `INTERNAL_API_KEY` kosong (`deps.py` saat ini mengizinkan semua request jika kosong), dan hindari penggunaan `api_key` query param pada WebSocket di production.
  2. Tidak perlu membangun ulang endpoint atau mengubah struktur service AI yang sudah ada.
