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
| **Sesi Interview** | `GET/POST /api/v1/interview/sessions`, `GET /sessions/active`, `GET /sessions/:id`, `POST /sessions/:id/start\|pause\|resume\|complete\|cancel` | Semua sesi baru bersifat **AI-only adaptive** (`interview_mode: "adaptive"`, `turns: []` saat create/start). `question_source` tidak lagi dikirim oleh FE; `"question_bank"` ditolak untuk sesi baru. Sesi lama (`legacy_batch`) tetap dapat dipulihkan. |
| **Pertanyaan Adaptif (Baru)** | `POST /api/v1/interview/sessions/:id/next-question` | Meminta **1 pertanyaan berikutnya** dari AI/ML (dengan konteks profil + `conversation_history` + evaluasi sebelumnya). Disarankan mengirim header `Idempotency-Key`. BE menegakkan batas `total_questions` (termasuk follow-up) dan mengembalikan `{ completed: true, reason: "MAX_QUESTIONS_REACHED", turn: null }` bila batas tercapai. |
| **Percakapan & Transkrip** | `GET/POST /api/v1/interview/sessions/:id/turns`, `POST /sessions/:id/turns/:turnId/attempts`, `PATCH /attempts/:attemptId/transcript` | Mendukung penyimpanan pertanyaan dari AI/ML, jawaban voice/text, serta edit transkrip sebelum submit. |
| **Evaluasi Jawaban** | `POST /api/v1/interview/attempts/:attemptId/submit`, `POST /attempts/:attemptId/retry`, `GET /attempts/:attemptId/evaluation` | **Wajib header `Idempotency-Key` saat submit.** Bila AI belum mengembalikan skor, tampilkan status/data yang tersedia tanpa angka palsu. |
| **Laporan Wawancara** | `POST /api/v1/interview/sessions/:id/evaluate`, `GET /api/v1/reports`, `GET /api/v1/reports/:id`, `GET /api/v1/interview/sessions/:id/report` | Daftar dan detail laporan wawancara beserta bukti kutipan terverifikasi. |
| **Materi Belajar** | `GET /api/v1/learning/units`, `GET /learning/units/:idOrSlug`, `GET /learning/lessons/:id`, `PATCH /learning/lessons/:id/progress`, `GET /learning/progress`, `GET /api/v1/learning-resources` | Materi persiapan wawancara universal dan tracking progres nyata. |
| **Settings & Hapus Data** | `GET/PATCH /api/v1/settings`, `DELETE /api/v1/interview/sessions/:id`, `DELETE /api/v1/account` | Pengaturan suara/aksesibilitas, hapus sesi, hapus akun. |

## 3. Pembagian Tugas Video Interview (Rina)

- **Frontend:** UI interview room (panel Rina kiri, preview kamera lokal kanan, area transkrip + toggle CC, mikrofon, kamera, jeda, akhiri, indikator state Rina, progress jumlah pertanyaan), kontrol kamera & mikrofon user, browser STT/TTS sementara, serta mencegah TTS dan mic overlap. Tidak mengirim/menyimpan raw video kamera ke backend.
- **AI/ML:** Pemrosesan adaptive interview (`POST /internal/v1/interview/next-question` — lihat [`AI_ML_ADAPTIVE_INTERVIEW_CONTRACT.md`](./AI_ML_ADAPTIVE_INTERVIEW_CONTRACT.md)), evaluasi bukti jawaban, laporan sesi, serta rencana audio/STT/TTS real-time pada fase berikutnya.
- **Backend:** Manajemen sesi AI-only adaptive, orkestrasi satu pertanyaan per giliran, batas maksimum pertanyaan, idempotency & concurrency, validasi akses & ownership, penyimpanan metadata sesi/turn/transcript/evaluasi/laporan, serta pengelolaan consent.
