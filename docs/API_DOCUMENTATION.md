# INKARIER Backend — API Documentation (v1)

**Base URL (Lokal):** `http://localhost:3000`
**Format Auth:** Cookie session dari Better Auth **atau** header `Authorization: Bearer <token>` (didapat dari field `token` atau header `set-auth-token` saat sign-up/sign-in).

---

## 1. Health & Info
- `GET /health/live` — Liveness check (`{ "status": "ok" }`)
- `GET /health/ready` — Readiness check (uji koneksi PostgreSQL)
- `GET /api/v1` — Info service & versi API

## 2. Authentication (Better Auth — `/api/auth/*`)
- `POST /api/auth/sign-up/email` — Daftar akun (`{ "name", "email", "password" }`)
- `POST /api/auth/sign-in/email` — Login (`{ "email", "password" }`)
- `POST /api/auth/sign-out` — Logout
- `GET /api/auth/get-session` — Cek sesi aktif
- `GET /api/v1/dev/outbox` *(hanya non-production)* — Lihat link verifikasi email/reset password lokal

## 3. Identity, Onboarding & Consent (M01 & M02)
- `GET /api/v1/me` — Info user aktif, profil, dan `routing` (`onboarding_done`, `riasec_done`, `preparation_done`, `next_step`)
- `GET /api/v1/profile` — Baca profil pengguna
- `PATCH /api/v1/profile` — Perbarui profil pengguna
- `PATCH /api/v1/onboarding` — Simpan data onboarding (`user_category`, `experience_level`, `education_context`, `field_of_interest`, `target_role`, `career_goals`, `complete: true`)
- `GET /api/v1/consents` — Daftar consent aktif & riwayat
- `POST /api/v1/consents` — Catat consent terpisah (`consent_type`: `microphone|camera|analytics|research|audio_storage`, `granted`, `policy_version`)
- `POST /api/v1/consents/:idOrType/revoke` — Cabut consent aktif

## 4. RIASEC Engine (M03)
- `GET /api/v1/assessments/riasec` — Ambil instrumen aktif, 18 item, draft aktif, dan hasil terakhir
- `GET /api/v1/assessments/riasec/draft` — Ambil/buat draft autosave
- `PUT /api/v1/assessments/riasec/draft` — Autosave jawaban parsial (`{ "instrument_version", "answers": { "<itemId>": 1..5 } }`)
- `POST /api/v1/assessments/riasec/submit` — Validasi 18 item lengkap & hitung skor deterministik 6 dimensi (`R, I, A, S, E, C`)
- `POST /api/v1/assessments/riasec/retake` — Mulai attempt baru tanpa menghapus hasil lama
- `GET /api/v1/assessments/riasec/attempts` — Riwayat seluruh attempt
- `GET /api/v1/assessments/riasec/attempts/:id` — Detail 1 attempt

## 5. Personalization & Dashboard (M04)
- `POST /api/v1/personalization/prepare` — Jalankan 6 tahap preparation nyata secara idempotent & pakai ulang cache jika konteks tidak berubah (opsional header `Idempotency-Key`, body `{ "force"?: boolean }`)
- `GET /api/v1/personalization/preparation/:id` — Cek status run & 6 langkahnya
- `POST /api/v1/personalization/preparation/:id/retry` — Ulangi langkah yang gagal
- `GET /api/v1/dashboard` — Data dashboard nyata akun aktif (termasuk empty state jujur)

## 6. Career Intelligence (M05)
- `GET /api/v1/careers?q=&field=&locale=` — Cari/filter katalog karier + provenance & status provider ESCO/O*NET
- `GET /api/v1/careers/:slug` — Detail karier, tasks, skills, provenance, freshness, `salary_note`
- `POST /api/v1/careers/compare` — Bandingkan 2–4 karier (`{ "slugs": ["backend-developer", "frontend-developer"] }`)
- `GET /api/v1/career-recommendations?refresh=false` — Rekomendasi multi-signal beserta `reason_codes`, `factors`, `unknowns`
- `POST /api/v1/career-recommendations/:id/hide` — Sembunyikan rekomendasi tertentu
- `PUT /api/v1/career-preferences` — Perbarui minat, bidang, bobot, locale, lokasi, atau slug yang dikecualikan
- `PUT /api/v1/profile/target-careers` — Simpan 1–5 target karier (`{ "career_slugs": [...], "primary_slug": "..." }`)

## 7. Skill Gap, Roadmap & Learning Hub (M06 & M07)
- `GET /api/v1/skill-profile` — Daftar skill target karier (skill yang belum diisi berstatus `"unknown"`, `self_rating: null`, bukan 0)
- `PATCH /api/v1/skills/:skillId/progress` — Perbarui `status` (`todo|learning|done`), `self_rating` (`1..5|null`), `evidence_note`
- `POST /api/v1/skills/:skillId/evidence` — Tambah bukti proyek/PKL/organisasi/tugas/portofolio
- `GET /api/v1/roadmap?career_slug=` — Ambil/buat roadmap aktif per target karier
- `PATCH /api/v1/roadmap/items/:itemId` — Perbarui status (`todo|learning|done`), urutan (`order_index`), judul/deskripsi item
- `GET /api/v1/learning-resources?skill_id=&career_slug=&level=&format=&locale=&q=` — Daftar materi belajar + status bookmark/selesai user
- `POST /api/v1/learning-resources/:id/bookmark` — Bookmark/unbookmark materi
- `PATCH /api/v1/learning-resources/:id/progress` — Perbarui `is_completed` / `progress_percent` (0–100)

## 8. Interview, Transcript & Evaluation (M08, M09, M10)
- `GET /api/v1/interview/sessions` — Daftar sesi interview user
- `POST /api/v1/interview/sessions` — Buat sesi 3 atau 5 pertanyaan terkurasi (`career_slug`, `target_role`, `experience_level`, `locale`, `modality: "voice"|"text"`, `total_questions: 3|5`)
- `GET /api/v1/interview/sessions/:id` — Ambil sesi, seluruh turns, attempts, dan evaluasi (untuk resume/recovery)
- `POST /api/v1/interview/sessions/:id/pause` — Pause sesi
- `POST /api/v1/interview/sessions/:id/resume` — Lanjutkan sesi (`auto_open_mic: false`)
- `POST /api/v1/interview/sessions/:id/turns/:turnId/attempts` — Buat attempt jawaban baru (`transcript_text`, `transcript_source: "voice"|"text"`, `stt_confidence`)
- `PATCH /api/v1/interview/attempts/:attemptId/transcript` — Edit transkrip sebelum evaluasi (`transcript_edited: true`, `transcript_version` naik)
- `POST /api/v1/interview/attempts/:attemptId/submit` — **Wajib header `Idempotency-Key`**. Memanggil AI/ML service, memverifikasi kutipan terhadap transkrip, dan menghitung skor deterministik 6 dimensi STAR
- `POST /api/v1/interview/attempts/:attemptId/retry` — Evaluasi ulang attempt tanpa menghapus riwayat evaluasi sebelumnya

## 9. Report & Progress (M11)
- `GET /api/v1/interview/sessions/:id/report` — Rapor lengkap berbasis bukti, `weak_turn_ids`, riwayat retry, versi rubrik & model, serta batas evaluasi
- `GET /api/v1/progress` — Riwayat sesi, tren skor, statistik skill/belajar, dan private streak dari `user_activity_days`

## 10. Settings & Privacy (M12)
- `GET /api/v1/settings` — Baca preferensi suara, teks, dan aksesibilitas
- `PATCH /api/v1/settings` — Perbarui preferensi (`locale`, `subtitle_enabled`, `voice_rate`, `voice_volume`, `input_method`, `font_size`, `contrast_mode`, `reduced_motion`)
- `GET /api/v1/privacy/export` — Ekspor seluruh data pribadi akun dalam JSON
- `DELETE /api/v1/interview/sessions/:id` — Hapus 1 sesi interview beserta turn/attempt/evaluasi terkait
- `DELETE /api/v1/account` — Hapus akun beserta seluruh data pribadi turunannya

## 11. Admin & Content Governance Foundation (M13 — Role `admin` / `editor`)
- `GET /api/v1/admin/questions` — Daftar bank soal
- `POST /api/v1/admin/questions` — Tambah draft soal baru
- `PATCH /api/v1/admin/questions/:id/status` — Ubah lifecycle status (`approved`/`published`/`retired` khusus `admin`)
- `GET /api/v1/admin/rubrics` & `PATCH /api/v1/admin/rubrics/:version` *(khusus `admin`)*
- `GET /api/v1/admin/riasec-instruments`
- `GET /api/v1/admin/model-manifests`
- `GET /api/v1/admin/audit-logs` *(khusus `admin`)*
