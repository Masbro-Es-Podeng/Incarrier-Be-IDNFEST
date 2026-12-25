# AI Integration Roadmap — INKARIER

Tanggal: 2026-12-25  
Status: Draft Rencana Integrasi Phase 2 (menunggu Phase 3 FE audit & persetujuan implementasi).

---

## Prioritas 1 — Sinkronisasi & Keamanan Kontrak Eksisting (`/internal/v1/*`)
1. **Fail-Closed Auth & Timeout Alignment**:
   - Pastikan `AI_SERVICE_BASE_URL` dan `AI_SERVICE_API_KEY` wajib di production BE (`src/config/env.ts`).
   - Pastikan `INTERNAL_API_KEY` wajib diisi pada environment production AI service agar `is_valid_internal_api_key` tidak mengizinkan request tanpa key.
   - Selaraskan `AI_SERVICE_TIMEOUT_MS` di BE (mis. `50000` ms) agar lebih besar dari `LLM_TIMEOUT_SECONDS` AI (`45` s di `.env.example`), menghindari retry prematur akibat timeout di tengah proses LLM.
2. **Cleanup Dead Client & Dokumentasi**:
   - Hapus `generateQuestionsWithAi` (`/internal/v1/interview/questions`) dari `ai-service.client.ts`.
   - Perbarui komentar pada `generateNextQuestionWithAi` dan `generateSessionReportWithAi` agar mencerminkan status aktif di `hono_v1.py`.

---

## Prioritas 2 — Integrasi Personalized Learning Path (Fitur Inti Produk)
*Dependensi: Interview evaluation & report sudah berjalan.*

1. **Adapter BE di `ai-service.client.ts`**:
   - Tambah `generateLearningPathWithAi()` → `POST /internal/ai/v1/learning-path/generate`.
   - Tambah `gradeLearningPathTestWithAi()` → `POST /internal/ai/v1/learning-path/grade-test`.
   - Tambahkan mapper eksplisit:
     - `experience_level`: `none | beginner` → `entry`/`junior`, `intermediate` → `intermediate`, `advanced` → `senior`.
     - `locale`: `id-ID` → `id`, `en-US` → `en`.
2. **Persistence & Answer Key Security (ADR-004, ADR-005, ADR-007)**:
   - Tambah tabel `learning_paths` (immutable snapshot + provenance) dan `learning_path_module_attempts`.
   - Saat mengembalikan modul ke FE, strip `correct_option_id`, `explanation` (sebelum submit), dan `answer_key_token`.
   - Saat grading, BE mengambil `items` & `answer_key_token` dari snapshot DB lalu mengirimkannya bersama jawaban user ke AI `/learning-path/grade-test`.

---

## Prioritas 3 — Integrasi Fitur AI Pendukung (Berdasarkan Kebutuhan FE di Phase 3)
1. **Coaching (`review`, `summary`, `instructor`)**:
   - Tambahkan adapter di BE jika UI report/review FE membutuhkan narasi coaching terpisah dari `/interview/reports`.
2. **Tracking Analysis (`/tracking/analyze`)**:
   - Integrasikan ke modul `progress` bila dashboard progress FE menampilkan analisis tren/kelemahan berulang dari AI.
3. **Realtime Assessment (`/assessment/realtime` / WS)**:
   - Jika fitur live-feedback selama interview masuk scope rilis, buat endpoint/WS proxy di BE (authentikasi session cookie di BE → header `X-Internal-API-Key` ke AI, tanpa query param `api_key`).

---

## Prioritas 4 — Contract & Integration Testing
1. Tambah unit test Zod schema di `incarrier-be/tests/unit.test.ts` untuk adapter Learning Path & Coaching.
2. Tambah contract/smoke test BE ↔ AI (menjalankan FastAPI AI dengan `LLM_PROVIDER=mock` + `INTERNAL_API_KEY` aktif) untuk memverifikasi status code, header auth, dan payload end-to-end.
