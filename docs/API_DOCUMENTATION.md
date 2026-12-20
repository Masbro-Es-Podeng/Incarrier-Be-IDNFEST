# INKARIER Backend — API Documentation (v1)

**Base URL (Lokal):** `http://localhost:3000`
**Format Auth:** Cookie session dari Better Auth **atau** header `Authorization: Bearer <token>` (didapat dari field `token` atau header `set-auth-token` saat sign-up/sign-in).

**Format Response Sukses:**
```json
{
  "data": {},
  "meta": { "request_id": "uuid" }
}
```

**Format Response Error:**
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request is invalid.",
    "retryable": false,
    "details": {}
  },
  "request_id": "uuid"
}
```

---

## 1. Health & Info
- `GET /health/live` — Liveness check (`{ "status": "ok" }`)
- `GET /health/ready` — Readiness check (uji koneksi PostgreSQL & status konfigurasi AI service)
- `GET /api/v1` — Info service & versi API

## 2. Authentication (Better Auth — `/api/auth/*`)
- `POST /api/auth/sign-up/email` — Daftar akun (`{ "name", "email", "password" }`)
- `POST /api/auth/sign-in/email` — Login (`{ "email", "password" }`)
- `POST /api/auth/sign-out` — Logout
- `GET /api/auth/get-session` — Cek sesi aktif
- `GET /api/v1/dev/outbox` *(hanya non-production)* — Lihat link verifikasi email/reset password lokal

## 3. Identity, Profile & Onboarding (`identity`)
- `GET /api/v1/me` — Info user aktif, profil, dan `routing` (`onboarding_done`, `has_interview_target`, `has_interview_session`, `next_step`)
- `GET /api/v1/profile` — Baca profil persiapan interview pengguna
- `PATCH /api/v1/profile` — Perbarui profil (`user_category`, `experience_level`, `education_context`, `major`, `work_experience`, `organization_experience`, `project_experience`, `highlighted_skills`, `preferred_locale`, `location`, `target_role`, dll.)
- `GET /api/v1/onboarding` — Baca status onboarding
- `PATCH /api/v1/onboarding` — Simpan/selesaikan onboarding (`user_category`, `experience_level`, serta konteks profil opsional, `complete: true`)

## 4. Interview Targets (`interview-targets`)
- `GET /api/v1/interview-targets` — Daftar target posisi pekerjaan milik user (mengembalikan `targets: [], total: 0` bila kosong)
- `POST /api/v1/interview-targets` — Buat target pekerjaan dinamis (`target_role`, `company_name?`, `job_description?`, `experience_level`, `interview_language`, `interview_type`: `general|hr|behavioral|technical|case_study|mixed`, `additional_context?`, `is_default`)
- `GET /api/v1/interview-targets/:id` — Detail target pekerjaan (dicek kepemilikan)
- `PATCH /api/v1/interview-targets/:id` — Perbarui target pekerjaan
- `DELETE /api/v1/interview-targets/:id` — Hapus target pekerjaan

## 5. Interview Session, Turns, Attempts & Evaluation (`interview`)
- `GET /api/v1/interview/sessions` — Daftar sesi interview user (query opsional: `status`, `limit`, `offset`)
- `GET /api/v1/interview/sessions/active` — Ambil sesi aktif terakhir (`created|in_progress|paused`) atau `session: null`
- `POST /api/v1/interview/sessions` — Buat sesi wawancara **AI-only adaptive** baru dengan `interview_target_id` atau input dinamis (`target_role`, `company_name?`, `job_description?`, `experience_level`, `interview_language`, `interview_type`, `additional_context?`, `modality`: `voice|text`, `total_questions`: `1..30`, `auto_start?`). Tidak membuat pertanyaan batch saat create (`turns: []`, `interview_mode: "adaptive"`, `question_generation_status: "pending_adaptive"`). `question_source` bersifat deprecated dan `"question_bank"` ditolak untuk sesi baru. Mendukung header `Idempotency-Key`.
- `GET /api/v1/interview/sessions/:id` — Detail sesi beserta `turns`, `attempts`, dan `evaluations` (termasuk `interview_mode: "adaptive" | "legacy_batch"`)
- `POST /api/v1/interview/sessions/:id/start` — Mulai sesi (`created` → `in_progress`). Tidak membuat batch pertanyaan; sesi lama dengan turns tetap dapat dilanjutkan.
- `POST /api/v1/interview/sessions/:id/next-question` — **Baru (Adaptive Interview).** Meminta **1 pertanyaan berikutnya** dari AI/ML (`POST /internal/v1/interview/next-question`, usulan kontrak di [`AI_ML_ADAPTIVE_INTERVIEW_CONTRACT.md`](./AI_ML_ADAPTIVE_INTERVIEW_CONTRACT.md)) berdasarkan konteks target, profil kandidat, dan seluruh `conversation_history` + evaluasi sebelumnya. Mendukung header `Idempotency-Key` dan proteksi concurrency (`FOR UPDATE` + in-process lock). Menegakkan batas `total_questions` (termasuk follow-up) dan mengembalikan `{ completed: true, reason: "MAX_QUESTIONS_REACHED", turn: null }` bila batas tercapai.
- `POST /api/v1/interview/sessions/:id/pause` — Pause sesi (`mic_should_be_off: true`)
- `POST /api/v1/interview/sessions/:id/resume` — Lanjutkan sesi (`auto_open_mic: false`)
- `POST /api/v1/interview/sessions/:id/complete` — Selesaikan sesi (`completed`) dan inisialisasi record laporan (`pending`)
- `POST /api/v1/interview/sessions/:id/cancel` — Batalkan sesi (`cancelled`)
- `GET /api/v1/interview/sessions/:id/turns` — Ambil riwayat percakapan (ordered turns + attempts + evaluations)
- `POST /api/v1/interview/sessions/:id/turns` — Simpan turn/pertanyaan baru (termasuk pertanyaan adaptif atau follow-up dari AI/ML)
- `POST /api/v1/interview/sessions/:id/turns/:turnId/attempts` — Simpan attempt jawaban (`transcript_text`, `transcript_source`: `voice|text`, `stt_confidence?`)
- `PATCH /api/v1/interview/attempts/:attemptId/transcript` — Edit transkrip sebelum evaluasi (`transcript_edited: true`, `transcript_version` naik)
- `POST /api/v1/interview/attempts/:attemptId/submit` — **Wajib header `Idempotency-Key`**. Mengirim jawaban ke AI/ML service, memverifikasi kutipan verbatim, dan menyimpan hasil evaluasi AI tanpa membuat skor palsu di backend.
- `POST /api/v1/interview/attempts/:attemptId/retry` — Evaluasi ulang attempt (mendukung header `Idempotency-Key`)
- `GET /api/v1/interview/attempts/:attemptId/evaluation` — Cek status dan hasil evaluasi attempt
- `POST /api/v1/interview/sessions/:id/evaluate` — Meminta generasi laporan sesi ke AI/ML service (`POST /internal/v1/interview/reports`)

## 6. Reports (`reports`)
- `GET /api/v1/reports` — Daftar riwayat laporan wawancara user (`reports: [], total: 0` bila kosong)
- `GET /api/v1/reports/:id` — Detail laporan berdasarkan `report_id` atau `session_id`
- `GET /api/v1/interview/sessions/:id/report` — Detail laporan sesi lengkap beserta dimensi, strengths, weaknesses, saran perbaikan, kutipan terverifikasi, dan riwayat attempt

## 7. Learning Management (`learning`)
- `GET /api/v1/learning/units` — Daftar unit materi persiapan interview universal + ringkasan progres user
- `GET /api/v1/learning/units/:idOrSlug` — Detail unit beserta daftar lesson terurut dan progres user
- `GET /api/v1/learning/lessons/:id` — Isi materi lesson (`content_markdown`) dan status selesai user
- `PATCH /api/v1/learning/lessons/:id/progress` — Perbarui `is_completed` / `progress_percent` (0–100)
- `GET /api/v1/learning/progress` — Ringkasan progres belajar user
- `GET /api/v1/learning-resources` — Daftar resource eksternal terkurasi (query: `level`, `locale`, `format`, `q`)
- `GET /api/v1/learning-resources/:id` — Detail resource
- `POST /api/v1/learning-resources/:id/bookmark` — Bookmark/unbookmark resource
- `PATCH /api/v1/learning-resources/:id/progress` — Perbarui progres baca resource

## 8. Progress & Dashboard (`progress`)
- `GET /api/v1/dashboard` — Ringkasan utama dashboard (profil, target wawancara, statistik latihan nyata, progres belajar, streak aktivitas, dan `is_empty_state`)
- `GET /api/v1/progress` & `GET /api/v1/progress/summary` — Statistik lengkap interview, tren skor dari AI/ML, riwayat sesi, statistik belajar, dan streak privat
- `GET /api/v1/progress/interviews` — Statistik dan riwayat latihan wawancara
- `GET /api/v1/progress/learning` — Statistik progres pembelajaran
- `GET /api/v1/progress/activity` — Aktivitas harian & streak dari `user_activity_days`

## 9. Settings, Consent & Privacy (`settings`, `consent`, `privacy`)
- `GET /api/v1/settings` & `PATCH /api/v1/settings` — Pengaturan bahasa, subtitle, kecepatan/volume suara, metode input, aksesibilitas
- `GET /api/v1/consents` — Daftar consent aktif & riwayat
- `POST /api/v1/consents` — Catat consent (`microphone`, `camera`, `analytics`, `research`, `audio_storage`)
- `POST /api/v1/consents/:idOrType/revoke` — Cabut consent aktif
- `GET /api/v1/privacy` — Informasi kebijakan privasi & kontrol data
- `GET /api/v1/privacy/export` — Ekspor seluruh data pribadi akun dalam format JSON
- `DELETE /api/v1/interview/sessions/:id` — Hapus 1 sesi interview beserta turn/attempt/evaluasi/laporannya
- `DELETE /api/v1/account` — Hapus akun beserta seluruh data pribadi terkait

## 10. Admin & Content Governance (`admin` — Role `admin` / `editor`)
- `GET /api/v1/admin/questions` & `POST /api/v1/admin/questions`
- `PATCH /api/v1/admin/questions/:id/status` *(approve/publish/retire khusus `admin`)*
- `GET /api/v1/admin/learning/units`, `POST /api/v1/admin/learning/units`, `POST /api/v1/admin/learning/units/:unitId/lessons`
- `GET /api/v1/admin/rubrics` & `PATCH /api/v1/admin/rubrics/:version` *(khusus `admin`)*
- `GET /api/v1/admin/model-manifests`
- `GET /api/v1/admin/audit-logs` *(khusus `admin`)*
