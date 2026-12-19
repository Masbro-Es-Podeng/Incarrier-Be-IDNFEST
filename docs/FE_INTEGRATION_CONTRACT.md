# INKARIER — Kontrak Integrasi Frontend ↔ Backend (v1)

Dokumen ini menyelaraskan **Frontend (FE)** dengan arsitektur backend **INKARIER — AI-Powered Interview Preparation Platform**. Detail payload lengkap tersedia di [`API_DOCUMENTATION.md`](./API_DOCUMENTATION.md).

## 1. Base URL, Auth & Header

- **Auth (Better Auth):** `GET/POST /api/auth/*` (`sign-up/email`, `sign-in/email`, `sign-out`, `get-session`).
- **Token/Cookie:** Gunakan cookie session atau `Authorization: Bearer <token>`.
- **CORS:** `credentials: true` untuk origin pada `CORS_ORIGINS` (default `http://localhost:5173`).
- **Header diizinkan:** `Content-Type`, `Authorization`, `X-Request-Id`, `Idempotency-Key`.
- **Format sukses:** `{ data, meta: { request_id } }`.
- **Format error:** `{ error: { code, message, retryable, details? }, request_id }`.

## 2. Alur Endpoint Utama

| Tahap FE | Endpoint Backend | Catatan |
| :--- | :--- | :--- |
| **Cek user & routing** | `GET /api/v1/me` | Baca `routing.next_step` (`"onboarding"` atau `"dashboard"`). Tidak ada lagi gate RIASEC/preparation. |
| **Profil & Onboarding** | `GET/PATCH /api/v1/profile`, `GET/PATCH /api/v1/onboarding` | Simpan pengalaman kerja, organisasi, proyek, jurusan, dan skill yang ingin ditampilkan sebagai konteks wawancara. |
| **Target Pekerjaan Dinamis** | `GET/POST /api/v1/interview-targets`, `GET/PATCH/DELETE /api/v1/interview-targets/:id` | Pengguna bebas memasukkan target role apa pun, nama perusahaan (opsional), JD (opsional), bahasa, dan jenis wawancara. |
| **Dashboard & Progres** | `GET /api/v1/dashboard`, `GET /api/v1/progress` | Menampilkan statistik latihan nyata, riwayat sesi, progres belajar, dan `is_empty_state: true` bila belum ada data. |
| **Consent & Privasi** | `GET/POST /api/v1/consents`, `POST /api/v1/consents/:idOrType/revoke`, `GET /api/v1/privacy`, `GET /api/v1/privacy/export` | Consent `microphone`, `camera`, `analytics`, `research`, `audio_storage` terpisah. Kamera & mic ditangani di FE. |
| **Sesi Interview** | `GET/POST /api/v1/interview/sessions`, `GET /sessions/active`, `GET /sessions/:id`, `POST /sessions/:id/start\|pause\|resume\|complete\|cancel` | Mendukung status `created`, `in_progress`, `paused`, `completed`, `cancelled`, `failed`. |
| **Percakapan & Transkrip** | `GET/POST /api/v1/interview/sessions/:id/turns`, `POST /sessions/:id/turns/:turnId/attempts`, `PATCH /attempts/:attemptId/transcript` | Mendukung penyimpanan pertanyaan dari AI/ML, jawaban voice/text, serta edit transkrip sebelum submit. |
| **Evaluasi Jawaban** | `POST /api/v1/interview/attempts/:attemptId/submit`, `POST /attempts/:attemptId/retry`, `GET /attempts/:attemptId/evaluation` | **Wajib header `Idempotency-Key` saat submit.** Bila AI belum mengembalikan skor, tampilkan status/data yang tersedia tanpa angka palsu. |
| **Laporan Wawancara** | `POST /api/v1/interview/sessions/:id/evaluate`, `GET /api/v1/reports`, `GET /api/v1/reports/:id`, `GET /api/v1/interview/sessions/:id/report` | Daftar dan detail laporan wawancara beserta bukti kutipan terverifikasi. |
| **Materi Belajar** | `GET /api/v1/learning/units`, `GET /learning/units/:idOrSlug`, `GET /learning/lessons/:id`, `PATCH /learning/lessons/:id/progress`, `GET /learning/progress`, `GET /api/v1/learning-resources` | Materi persiapan wawancara universal dan tracking progres nyata. |
| **Settings & Hapus Data** | `GET/PATCH /api/v1/settings`, `DELETE /api/v1/interview/sessions/:id`, `DELETE /api/v1/account` | Pengaturan suara/aksesibilitas, hapus sesi, hapus akun. |

## 3. Pembagian Tugas Video Interview (Rina)

- **Frontend:** UI interview room, kontrol kamera & mikrofon user, visualisasi audio, tampilan avatar Rina, serta mencegah TTS dan mic overlap.
- **AI/ML:** Pemrosesan suara/STT, respons suara, pertanyaan adaptif, dan analisis jawaban.
- **Backend:** Manajemen sesi, validasi akses & ownership, penyimpanan metadata sesi/turn/transcript/evaluasi/laporan, serta pengelolaan consent.
