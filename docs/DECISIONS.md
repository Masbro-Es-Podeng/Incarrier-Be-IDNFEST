# Architecture Decision Records (ADR) — InCarrier

Dokumen ini mengunci keputusan awal agar agent tidak mengambil keputusan berbeda-beda pada setiap sesi vibe coding. Keputusan dapat berubah melalui diskusi, bukan diam-diam lewat implementasi.

## ADR-001 — Backend Hono adalah system of record

**Status:** Accepted (recommended)  
**Decision:** BE menguasai auth, permission, DB, session, reports, learning path, progress dan AI orchestration. AI service stateless; FE hanya memanggil BE.  
**Reason:** Menghindari tiga sumber kebenaran dan memastikan satu tempat untuk policy/ownership.

## ADR-002 — Google OAuth only untuk browser

**Status:** Implemented in codebase (2026-12-25); local dev testing reset approved & executed; staging/production account migration policy still required before production rollout.  
**Decision:** Google OAuth adalah satu-satunya login UI. Better Auth mengelola callback dan cookie session (`HttpOnly`, `Secure` pada HTTPS/production, `SameSite`, `disableImplicitLinking: true`). Password browser flow dan Better Auth `bearer()` plugin dinonaktifkan.  
**Reason:** Sesuai kebutuhan produk yang dinyatakan dan mengurangi pengelolaan password.  
**Constraint:**
- **Local development**: Reset akun testing lokal (`localhost:5432/inkarier`) disetujui secara khusus oleh Product Owner setelah verifikasi environment dan backup pasca-migration `0003`/`0004`.
- **Staging/Production**: Strategi migrasi akun nyata (Opsi A/B/C di `AUTH_SECURITY.md`) tetap wajib disetujui terpisah sebelum deploy production; keputusan reset testing lokal tidak berlaku untuk staging/production.

## ADR-003 — Static curated content bukan fake user data

**Status:** Superseded by ADR-015 (2026-12-25).  
**Decision:** Keputusan lama yang mengizinkan materi interview universal disimpan statis/versioned sebagai sumber fitur Learning Path telah dicabut oleh **ADR-015**. Progress, score, weakness, history, interview questions, learning path, dan test result wajib berasal dari data aktual user dan layanan AI — tanpa static question bank, tanpa static learning curriculum, dan tanpa dummy runtime data.  
**Reason:** Menjaga konsistensi product scope berbasis AI dinamis dan mencegah fallback konten statis dianggap sebagai hasil personalisasi.

## ADR-004 — Personal learning path dibuat dari data evaluasi aktual

**Status:** Proposed baseline.  
**Decision:** Minimal 2 jawaban valid yang sudah dievaluasi dari sesi completed sebelum generator dipanggil.  
**Reason:** `has_interview_session` bukan bukti evaluasi cukup.  
**Config:** Threshold dapat disesuaikan melalui config setelah validasi user research; tidak hardcode di banyak tempat.

## ADR-005 — Learning path adalah immutable snapshot

**Status:** Accepted.  
**Decision:** Simpan input provenance dan output modules sebagai snapshot. Path baru supersede path lama, bukan menulis ulang sejarah.  
**Reason:** Hasil AI dapat berubah seiring model/prompt/content versions.

## ADR-006 — Canonical evaluator tetap satu

**Status:** Accepted.  
**Decision:** Pertahankan evidence extraction/final evaluator yang sudah digunakan BE sebagai score-of-record sampai rubrik/contract review menyetujui perubahan. Review/Summary/Instructor adalah derived coaching artifacts. Realtime provisional.  
**Reason:** Mencegah skor ganda yang berbeda untuk jawaban sama.

## ADR-007 — Dua tabel learning baru, tidak membangun LMS kedua

**Status:** Proposed.  
**Decision:** Tambah `learning_paths` dan `learning_path_module_attempts` saja sebagai baseline; snapshot konten/path berada dalam JSON yang tervalidasi.  
**Reason:** Cukup untuk persistence personal path dan tes; tidak butuh workflow engine atau schema builder.

## ADR-008 — Admin fokus pada governance

**Status:** Proposed.  
**Decision:** Admin/editor mengelola materi aktif, rubric, model manifest, approval dan audit. Tidak membuat admin CRM atau dashboard luas.  
**Reason:** Admin harus mengubah sesuatu yang benar-benar dipakai produk.

## ADR-009 — Legacy cleanup bertahap

**Status:** Accepted.  
**Decision:** Deprecate dulu, cek usage/migrasi, baru drop schema.  
**Reason:** Menghindari kehilangan data produksi saat refactor.


## ADR-010 — Product scope: interview preparation only

**Status:** Accepted by product owner (baseline 2026-12-25).  
**Decision:** InCarrier berfokus pada persiapan interview: target → simulasi → report → personal path → practice → re-interview. Psikotes, job board, career matching, dan tes seleksi umum bukan core scope.  
**Reason:** Menyatukan fitur AI yang sudah ada ke satu masalah pengguna dan menghindari produk menjadi LMS/job portal generik.

## ADR-011 — Personal Learning Path only

**Status:** Accepted & Refined by ADR-015 (2026-12-25).  
**Decision:** Personal Learning Path dibuat secara dinamis oleh AI dari hasil evaluasi interview aktual pengguna; implementasi static learning curriculum (10 world / 45 lesson universal, static learning units/resources) dihapus dari runtime produk. Format tes baseline adalah `multiple_choice`, `error_spotting`, dan `star_scenario` yang dihasilkan dan dinilai melalui layanan AI.  
**Reason:** Seluruh fitur belajar harus terikat pada bukti kelemahan wawancara aktual pengguna dan tidak boleh menyajikan kurikulum statis atau fallback materi contoh.

## ADR-012 — Dual audience, one product

**Status:** Accepted by product owner (baseline 2026-12-25).  
**Decision:** Produk melayani fresh graduate/first-job seeker dan experienced job seeker dalam satu journey. Pertanyaan mengikuti konteks bukti pengalaman dan `experience_level` target (`entry`, `junior`, `intermediate`, `senior`).  
**Constraint:** Konten AI yang ditemukan belum membuktikan coverage semua level; release claims harus menunggu review dan test coverage.

## ADR-013 — Bilingual product with separate UI/interview locale

**Status:** Accepted by product owner (baseline 2026-12-25).  
**Decision:** Rilis awal menargetkan `id-ID` dan `en-US`. `ui_locale` dan `interview_locale` disimpan/dipilih terpisah.  
**Constraint:** Question bank dan rubric English harus direview untuk semantic parity. Jangan memperlakukan generic `language` schema sebagai dukungan semua bahasa.

## ADR-014 — Technical interview depth is gated by domain rubric

**Status:** Proposed.  
**Decision:** Interview naratif tentang pengalaman proyek/pemecahan masalah dapat masuk baseline. Coding test, SQL assessment, system design scoring, dan work-sample assessment tidak dipromosikan sebagai fitur sampai evaluator, rubric, dan benchmark domain-spesifik tersedia.  
**Reason:** Tidak memaksakan STAR rubric untuk menilai kompetensi teknis yang membutuhkan kriteria berbeda.

## ADR-015 — Penghapusan Total Static Question Bank, Static Learning Curriculum, dan Dummy Product Data

**Status:** Accepted by product owner (Addendum Phase 5, 2026-12-25). Supersedes ADR-003 and refines ADR-011 & ADR-013.  
**Decision:**
1. Seluruh **static interview question bank**, hardcoded interview questions, seed question bank, dan runtime fallback yang mengembalikan pertanyaan contoh ketika AI gagal wajib dihapus dari runtime `IDN-FE`, `incarrier-be`, dan `Incarrier-AI-IDNFEST`.
2. Seluruh **static learning content** (static 10-world / 45-lesson curriculum, hardcoded lessons, static learning modules, legacy learning units/resources, serta fallback modul/kuis contoh saat AI gagal) wajib dihapus dari runtime produk.
3. Seluruh **dummy product data** pada runtime (dummy users, career targets, sessions, questions, transcripts, evaluations, reports, learning paths, attempts, progress/statistics) dilarang keras; tampilkan empty state yang jujur saat data aktual belum tersedia.
4. **Arsitektur Pengganti**:
   - **Interview Questions**: FE meminta sesi ke BE → BE mengirim konteks Career Target & riwayat percakapan ke AI → AI menghasilkan pertanyaan adaptif secara dinamis → BE menyimpan pertanyaan dan jawaban aktual.
   - **Learning Path**: Hanya tersedia setelah bukti evaluasi interview memenuhi syarat (ADR-004) → AI membaca evaluasi aktual dan menghasilkan Personalized Learning Path → BE menyimpan snapshot & mengelola attempt/grading via AI (`learning_paths` & `learning_path_module_attempts`).
   - **Progress & Reports**: 100% dihitung dari data persisten milik pengguna.
   - **AI Failure Semantics**: Tampilkan error state / retry (`502`/`503`); dilarang mengembalikan pertanyaan statis, modul contoh, narasi fallback statis yang menyamar sebagai hasil AI, atau skor palsu.
5. **Batas Pelestarian**: Pertahankan technical rubric (`rubric_star_v1.json`), prompt templates, pipeline AI (extractor, quote validator, scorer, evaluator, coaching, learning path generator/grader, realtime assessor), Better Auth, user-owned data, dan isolated test/benchmark fixtures (tidak boleh masuk runtime/production).  
**Reason:** Memastikan produk InCarrier 100% digerakkan oleh konteks pengguna aktual dan AI service sesuai visi produk, tanpa jalur fallback statis tersembunyi.

## ADR-016 — Execution-Sequence Override: Post-MVP Batch 6 (`T-11`..`T-16`) Before Phase 6 & Phase 7

**Status:** Accepted by project owner (2026-12-25)  
**Decision:** Atas arahan eksplisit project owner, pekerjaan Post-MVP Batch 6 (`T-11` Coaching & Tracking, `T-12` Bilingual UI & Content Quality, `T-13` Realtime Assessment, `T-14` Redis-Backed Rate Limiting, `T-15` Frontend Performance & Code Splitting, `T-16` Remaining Legacy Schema Deprecation) dieksekusi lebih awal **sebelum** Phase 6 (Full Live E2E Verification) dan Phase 7 (Release Preparation).  
**Scope & Boundaries:**
- Keputusan ini **hanya** mengubah urutan eksekusi implementasi lokal/repository untuk proyek kompetisi (target FE Netlify; BE & AI membutuhkan hosting terpisah yang belum diputuskan/dideploy).
- Keputusan ini **TIDAK** menyatakan Phase 6 atau Phase 7 telah lulus, **TIDAK** menghapus atau melonggarkan external blockers (`EB-02` Google OAuth credentials, `EB-03` Account Migration policy, `EB-04` HR/Product OD-09 rubric approval), dan **TIDAK** memberi izin deployment ke Netlify/production maupun migrasi destruktif pada staging/production.
- Seluruh status persetujuan rubrik (`rubric_star_v1` `review`, `star-v1-id` `pending_approval` / `scoring_enabled: false`) dan kebijakan non-destruktif tetap berlaku penuh.
