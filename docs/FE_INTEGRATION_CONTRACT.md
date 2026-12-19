# INKARIER — Kontrak Integrasi Frontend ↔ Backend (P0)

Dokumen ringkas agar tim **Frontend (FE)** langsung selaras dengan endpoint aktif di `incarrier-be` dan memenuhi **PRD v3.0 (AC-01 sampai AC-16)**. Detail payload lengkap tersedia di [`API_DOCUMENTATION.md`](./API_DOCUMENTATION.md).

## 1. Base URL, Auth & Header Wajib

- **Auth (Better Auth):** `GET/POST /api/auth/*` (contoh: `POST /api/auth/sign-up/email`, `POST /api/auth/sign-in/email`, `POST /api/auth/sign-out`).
- **CORS:** `credentials: true` diaktifkan untuk origin di `CORS_ORIGINS` (default `http://localhost:5173`).
- **Header diizinkan:** `Content-Type`, `Authorization`, `X-Request-Id`, `Idempotency-Key`.
- **Format error seragam:** `{ error: { code, message, retryable, details? }, request_id }`.
- **Format sukses seragam:** `{ data, meta: { request_id } }`.

## 2. Alur Endpoint P0 End-to-End

| Tahap FE | Endpoint Backend | Catatan Alignment PRD |
| :--- | :--- | :--- |
| **Cek status user / routing (AC-01)** | `GET /api/v1/me` | Baca field `routing` untuk arahkan user ke `/onboarding` → `/asesmen` → `/persiapan` → `/beranda`. |
| **Profil & Onboarding** | `GET/PATCH /api/v1/profile`, `PATCH /api/v1/onboarding` | Simpan kategori (`fresh graduate`/`job seeker`/`lainnya`), tingkat pengalaman, pendidikan, tujuan karier. |
| **Consent terpisah (OD-02)** | `GET/POST /api/v1/consents`, `POST /api/v1/consents/:idOrType/revoke` | Consent `microphone`, `camera`, `analytics`, `research` terpisah. Kamera default **off** (preview lokal saja, tanpa upload/face analysis). |
| **Asesmen RIASEC (AC-02, AC-03)** | `GET /api/v1/assessments/riasec`, `GET/PUT /draft`, `POST /submit`, `POST /retake`, `GET /attempts`, `GET /attempts/:id` | Autosave setiap jawaban; resume setelah reload. Tampilkan hasil sebagai **eksploratif**, bukan psikotes/label permanen. |
| **Personalization & Preparation (AC-15)** | `POST /api/v1/personalization/prepare`, `GET /preparation/:id`, `POST /preparation/:id/retry` | Tampilkan progres dari step backend nyata; tampilkan tombol retry bila gagal. |
| **Dashboard (AC-16)** | `GET /api/v1/dashboard` | Jangan hardcode statistik; tampilkan empty state jujur untuk akun baru. |
| **Career Explorer (AC-04)** | `GET /api/v1/careers`, `GET /careers/:slug`, `POST /careers/compare`, `GET /career-recommendations`, `POST /career-recommendations/:id/hide`, `PUT /career-preferences`, `PUT /profile/target-careers` | Tampilkan reason codes, sumber, freshness, dan catatan gaji jujur (jangan mengarang angka gaji). |
| **Skill Gap & Roadmap** | `GET /api/v1/skill-profile`, `PATCH /skills/:skillId/progress`, `POST /skills/:skillId/evidence`, `GET /roadmap`, `PATCH /roadmap/items/:itemId` | `unknown` ≠ `0`; self-rating wajib diberi label *self-reported*. |
| **Learning Hub** | `GET /api/v1/learning-resources`, `POST /learning-resources/:id/bookmark`, `PATCH /learning-resources/:id/progress` | Tampilkan domain/provider, format, level, locale, license note, dan last checked. |
| **Interview Setup & Lifecycle (AC-05, AC-06)** | `GET/POST /api/v1/interview/sessions`, `GET /sessions/:id`, `POST /sessions/:id/pause`, `POST /sessions/:id/resume` | `total_questions` hanya `3` atau `5`; `modality`: `voice` atau `text`. FE wajib menjaga TTS (`HR_SPEAKING`) dan Mic (`RECORDING`) tidak pernah overlap. |
| **Transcript & Attempt (AC-07, AC-08)** | `POST /api/v1/interview/sessions/:id/turns/:turnId/attempts`, `PATCH /attempts/:attemptId/transcript`, `POST /attempts/:attemptId/submit`, `POST /attempts/:attemptId/retry` | Wajib sediakan layar *transcript review* sebelum `/submit`. Kirim `transcript_source` (`voice`/`text`), gunakan `Idempotency-Key` pada submit. Jika `overall_score === null`, tampilkan pesan *"belum cukup bukti untuk menilai"* + alasan (`sufficiency_reasons`). |
| **Report & Progress (AC-09)** | `GET /api/v1/interview/sessions/:id/report`, `GET /api/v1/progress` | Tampilkan kutipan bukti verbatim, dimensi rubrik, versi rubrik & model, serta disclaimer simulasi latihan. Streak bersifat privat. |
| **Settings & Privacy (AC-11, AC-12)** | `GET/PATCH /api/v1/settings`, `GET /api/v1/privacy/export`, `DELETE /api/v1/interview/sessions/:id`, `DELETE /api/v1/account` | Sediakan export JSON, hapus sesi, hapus akun. Saat logout, bersihkan draft & cache pribadi di browser. |

## 3. Guardrails Wajib di Sisi FE (Tidak Ditangani Backend)

1. **Voice Orchestrator State Machine (AC-06):**
   - `HR_SPEAKING` (TTS on, mic off) → `HANDOFF` (echo-tail buffer) → `WAITING_FOR_USER` → `RECORDING` (user manual start/stop) → `TRANSCRIBING` → `TRANSCRIPT_REVIEW` → `EVALUATING` → `FEEDBACK`.
   - Error izin/mic/perangkat **selalu** mengembalikan mic ke `off` dan membuka fallback input teks.
2. **Offline / PWA (AC-10, AC-12):**
   - Jangan pernah cache respons `/api/v1/*` pribadi (profil, transkrip, rapor) di *shared service worker cache*.
   - Indikator offline harus jujur menjelaskan kemampuan yang benar-benar tersedia di perangkat.
3. **Aksesibilitas (PRD §12.3):**
   - Target WCAG 2.2 AA: navigasi keyboard penuh, fokus terlihat, subtitle untuk suara Rina, `reduced motion` dihormati, label jelas pada kontrol mic/audio.
4. **No Fake UI (PRD §2.5):**
   - Tidak boleh ada angka dummy, progres loading palsu, tombol dekoratif, atau klaim "AI menentukan karier / setara HRD".
