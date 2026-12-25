# INKARIER — Daftar Halaman FE & Sinkronisasi BE (v2 — Post-Restructuring)

**Panduan UI, sitemap route FE, fungsi setiap halaman, serta endpoint backend `incarrier-be` yang harus dihubungkan setelah restrukturisasi produk.**

> **TUJUAN DOKUMEN**
> Menjadi pegangan bersama tim Frontend (FE) dan Backend (BE) agar route halaman, isi UI, alur pengguna, dan pemakaian API selaras dengan arah produk terbaru INKARIER: **AI-Powered Interview Preparation Platform**.

---

## Ringkasan Perubahan Penting dari Versi Sebelumnya

| Aspek | Versi Lama (PRD v3.0) | Versi Baru (Sekarang — Aktif di BE) |
| :--- | :--- | :--- |
| **Fokus Produk** | Eksplorasi karier, RIASEC, skill gap, roadmap | **Simulasi & persiapan wawancara kerja berbasis AI** |
| **Alur User Baru** | `/` → `/register` → `/onboarding` → `/asesmen` → `/hasil` → `/persiapan` → `/beranda` | `/` → `/register` → `/onboarding` → `/beranda` |
| **Target Pekerjaan** | Wajib pilih dari katalog profesi (`career_catalog`) | **Input dinamis bebas** (role apa pun, perusahaan opsional, JD opsional, bahasa, jenis interview) |
| **Route yang Dihapus di BE** | `/assessments/riasec/*`, `/personalization/*`, `/careers*`, `/skill-profile`, `/roadmap*` | **Sudah di-unmount (`404`)** — hapus/sembunyikan halaman terkait di FE |
| **Scoring & Evaluasi** | BE menghitung skor deterministik sendiri | **AI/ML menentukan evaluasi & skor**; BE memvalidasi kutipan & menyimpan hasil apa adanya (tanpa angka palsu) |
| **Navigasi Global** | Beranda, Eksplorasi, Latihan, Progres, Pengaturan | **Beranda, Target, Latihan, Belajar, Progres, Pengaturan** (atau max 5 menu dengan Target masuk di Latihan/Beranda) |

---

## 1. Sitemap FE yang Disarankan

> **ALUR WAJIB PENGGUNA BARU**
> `/` → `/register` → `/onboarding` → `/beranda`

| Area | Route FE | Hubungan / Isi |
| :--- | :--- | :--- |
| **Publik** | `/` | Landing page, penjelasan platform persiapan interview & batas AI, CTA daftar/masuk. |
| **Autentikasi** | `/register`, `/login` | Buat akun, masuk, logout melalui Better Auth. |
| **Aktivasi Akun** | `/onboarding` | Profil persiapan interview (kategori, level pengalaman, pendidikan/jurusan, pengalaman, skill), consent bertahap. |
| **Beranda** | `/beranda` | Dashboard personal: ringkasan latihan nyata, target wawancara, progres belajar, streak privat, empty state jujur. |
| **Target Pekerjaan** | `/target` *(atau modal/tab di `/latihan`)* | Kelola daftar target pekerjaan dinamis (role bebas, perusahaan opsional, JD opsional, bahasa, jenis interview). |
| **Belajar** | `/belajar`, `/belajar/:unitSlug` | Materi persiapan wawancara universal (unit & lesson terstruktur + resource eksternal) & progress belajar. |
| **Latihan** | `/latihan`, `/latihan/sesi/:id` | Setup sesi (pilih target atau isi baru) + device check, ruang interview Rina, transcript review, evaluasi/retry. |
| **Laporan** | `/laporan`, `/laporan/:id` | Daftar riwayat laporan wawancara & detail rapor sesi berbasis bukti kutipan. |
| **Progres** | `/progres` | Riwayat sesi, tren skor (hanya dari AI), statistik belajar, dan streak privat. |
| **Pengaturan** | `/pengaturan`, `/privasi` | Preferensi suara/aksesibilitas, profil, consent, export JSON, hapus sesi, hapus akun. |
| **Terbatas** | `/admin/*` | Content Studio untuk role `editor`/`admin` (P2 — bukan navigasi user umum). |

### Halaman Lama yang Harus Dihapus / Dinonaktifkan di FE
- `/asesmen` (RIASEC)
- `/hasil` (Hasil RIASEC)
- `/persiapan` (Personalization 6-step)
- `/karier` & `/karier/:slug` (Career Explorer)
- `/roadmap` (Skill Gap & Career Roadmap)

### Aturan Routing Setelah Login
1. Panggil `GET /api/v1/me` dan baca object `routing`:
   - `onboarding_done`: `boolean`
   - `has_interview_target`: `boolean`
   - `has_interview_session`: `boolean`
   - `next_step`: `"onboarding"` | `"dashboard"`
2. Jika `next_step === "onboarding"`, arahkan ke `/onboarding`. Jika `"dashboard"`, arahkan ke `/beranda`.
3. Semua halaman aplikasi (kecuali `/`, `/register`, `/login`) wajib dilindungi sesi akun.

---

## 2. Daftar Halaman FE & Sinkronisasi BE

### 1. Landing Page (`/` — P0)
- **Isi UI:** Penjelasan INKARIER sebagai *AI-Powered Interview Preparation Platform*, simulasi wawancara bersama Rina, materi persiapan interview, CTA Daftar & Masuk, serta disclaimer bahwa platform adalah alat latihan (bukan keputusan rekrutmen HRD).
- **Sinkronisasi BE:** Tidak perlu API khusus.

### 2. Register (`/register` — P0) & Login (`/login` — P0)
- **Isi UI:** Form daftar (`name`, `email`, `password` min 8 karakter), form login, lupa password/verifikasi email (jika aktif), state loading & error.
- **Sinkronisasi BE:**
  - `POST /api/auth/sign-up/email`
  - `POST /api/auth/sign-in/email`
  - `GET /api/auth/get-session`
  - `POST /api/auth/sign-out`
  - Setelah login/register sukses, panggil `GET /api/v1/me` untuk routing.

### 3. Onboarding & Profil (`/onboarding` — P0)
- **Isi UI:** Kategori pengguna (`fresh_graduate`, `job_seeker`, `beginner_no_experience`, `other`), tingkat pengalaman (`none`, `beginner`, `intermediate`, `advanced`), serta konteks opsional persiapan interview: pendidikan (`education_context`), jurusan (`major`), pengalaman kerja (`work_experience`), organisasi (`organization_experience`), proyek (`project_experience`), dan skill yang ingin ditampilkan (`highlighted_skills`).
- **Sinkronisasi BE:**
  - `GET /api/v1/onboarding` & `PATCH /api/v1/onboarding` (`complete: true` cukup membutuhkan `user_category` & `experience_level`)
  - `GET /api/v1/profile` & `PATCH /api/v1/profile`
  - `GET /api/v1/consents` & `POST /api/v1/consents` (consent `analytics`/`research` terpisah; jangan minta mic/kamera sebelum fitur dipakai)

### 4. Beranda / Dashboard (`/beranda` — P0)
- **Isi UI:** Sapaan personal, pintasan ke target & latihan interview, ringkasan `interview_stats`, `recent_sessions`, `learning_stats`, `private_streak`, dan *empty state* jujur bila `is_empty_state === true`.
- **Sinkronisasi BE:** `GET /api/v1/dashboard` (atau `GET /api/v1/progress/summary`).

### 5. Target Pekerjaan Dinamis (`/target` — P0)
- **Isi UI:** Daftar target pekerjaan milik user; form tambah/edit target dengan input bebas: `target_role` (wajib), `company_name` (opsional), `job_description` (opsional), `experience_level`, `interview_language`, `interview_type` (`general | hr | behavioral | technical | case_study | mixed`), `additional_context` (opsional), `is_default`.
- **Sinkronisasi BE:**
  - `GET /api/v1/interview-targets`
  - `POST /api/v1/interview-targets`
  - `GET /api/v1/interview-targets/:id`
  - `PATCH /api/v1/interview-targets/:id`
  - `DELETE /api/v1/interview-targets/:id`

### 6. Materi Belajar (`/belajar` & `/belajar/:unitSlug` — P0)
- **Isi UI:** Daftar unit materi persiapan interview universal (mis. Dasar Wawancara, Metode STAR, Pertanyaan Umum HRD), daftar lesson per unit, tampilan isi materi (`content_markdown`), tombol tandai selesai, serta daftar resource eksternal terkurasi.
- **Sinkronisasi BE:**
  - `GET /api/v1/learning/units`
  - `GET /api/v1/learning/units/:idOrSlug`
  - `GET /api/v1/learning/lessons/:id`
  - `PATCH /api/v1/learning/lessons/:id/progress`
  - `GET /api/v1/learning/progress`
  - `GET /api/v1/learning-resources`, `POST /api/v1/learning-resources/:id/bookmark`, `PATCH /api/v1/learning-resources/:id/progress`

### 7. Setup Interview & Device Check (`/latihan` — P0)
- **Isi UI:** Pilih `interview_target_id` yang sudah ada **atau** isi target role/perusahaan/JD langsung, pilih `modality` (`voice | text`), `total_questions` (`1..30`), dan `question_source` (`auto | ai | deferred`). Panel device check (izin mic, speaker, kamera off default) tetap sebagai state di `/latihan`.
- **Sinkronisasi BE:**
  - `GET /api/v1/interview-targets`
  - `GET /api/v1/interview/sessions/active` (cek apakah ada sesi yang belum selesai untuk dilanjutkan)
  - `POST /api/v1/interview/sessions` (mendukung `Idempotency-Key`)
  - `GET/POST /api/v1/consents`

### 8. Rina Interview Room (`/latihan/sesi/:id` — P0)
- **Isi UI:** Avatar Rina, pertanyaan, subtitle, kontrol mic/audio (TTS Rina dan mic tidak boleh overlap), tombol pause/resume/cancel/complete, fallback input teks, layar *Transcript Review*, serta state *Evaluating / Error / Retry*.
- **Sinkronisasi BE:**
  - `GET /api/v1/interview/sessions/:id` & `GET /api/v1/interview/sessions/:id/turns`
  - `POST /api/v1/interview/sessions/:id/start`
  - `POST /api/v1/interview/sessions/:id/pause` & `POST .../resume`
  - `POST /api/v1/interview/sessions/:id/complete` & `POST .../cancel`
  - `POST /api/v1/interview/sessions/:id/turns` (bila menambah turn adaptif dari integrasi)
  - `POST /api/v1/interview/sessions/:id/turns/:turnId/attempts` (simpan jawaban)
  - `PATCH /api/v1/interview/attempts/:attemptId/transcript` (edit transkrip sebelum submit)
  - `POST /api/v1/interview/attempts/:attemptId/submit` (**wajib header `Idempotency-Key`**)
  - `POST /api/v1/interview/attempts/:attemptId/retry` & `GET /api/v1/interview/attempts/:attemptId/evaluation`

### 9. Daftar & Detail Laporan (`/laporan` & `/laporan/:id` — P0)
- **Isi UI:** Daftar seluruh laporan sesi wawancara, ringkasan skor (hanya tampilkan angka jika `overall_score !== null`), dimensi, strengths, weaknesses, saran perbaikan, kutipan bukti verbatim, versi evaluasi/model, dan disclaimer latihan.
- **Sinkronisasi BE:**
  - `POST /api/v1/interview/sessions/:id/evaluate` (meminta generasi laporan sesi ke AI/ML)
  - `GET /api/v1/reports`
  - `GET /api/v1/reports/:id` (atau `GET /api/v1/interview/sessions/:id/report`)

### 10. Progres & Riwayat (`/progres` — P0)
- **Isi UI:** Statistik latihan wawancara, tren skor dari AI/ML, riwayat sesi, progres belajar, dan streak pribadi.
- **Sinkronisasi BE:** `GET /api/v1/progress`, `GET /api/v1/progress/interviews`, `GET /api/v1/progress/learning`, `GET /api/v1/progress/activity`.

### 11. Pengaturan & Privasi (`/pengaturan`, `/privasi` — P0)
- **Isi UI:** Preferensi bahasa, subtitle, kecepatan/volume suara, metode input, ukuran font, kontras, reduced motion, edit profil, riwayat consent (grant/revoke), info privasi, export JSON, hapus 1 sesi interview, hapus akun, dan logout.
- **Sinkronisasi BE:**
  - `GET/PATCH /api/v1/settings`
  - `GET/PATCH /api/v1/profile`
  - `GET/POST /api/v1/consents`, `POST /api/v1/consents/:idOrType/revoke`
  - `GET /api/v1/privacy`, `GET /api/v1/privacy/export`
  - `DELETE /api/v1/interview/sessions/:id`
  - `DELETE /api/v1/account`

---

## 3. Aturan Kontrak Request/Response yang Wajib Diikuti FE

- **Base URL lokal:** `http://localhost:3000` · **Prefix API:** `/api/v1` · **Auth:** `/api/auth/*`.
- **Auth Mode:** Cookie session (`credentials: "include"`) atau `Authorization: Bearer <token>`.
- **Format Sukses:** `{ "data": ..., "meta": { "request_id": "..." } }`.
- **Format Error:** `{ "error": { "code": "...", "message": "...", "retryable": false, "details": ... }, "request_id": "..." }`.
- **No Fake UI:** Jangan menampilkan angka dummy/hardcoded. Jika `overall_score === null`, tampilkan pesan bahwa evaluasi/skor belum tersedia dari AI tanpa menggantinya dengan `0`.
