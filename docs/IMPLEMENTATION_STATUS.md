# INKARIER Backend — Implementation Status

Dokumen ini mencatat status implementasi aktual pada workspace `e:\incarrier-be` berdasarkan **INKARIER Backend System Blueprint v3.1** dan **INKARIER PRD v3.0**.

## Ringkasan Modul (M01–M14)

| Modul | Nama | Status | Lokasi Kode Utama |
| :--- | :--- | :--- | :--- |
| **M01** | Identity & User (Better Auth, `/api/v1/me`, `/api/v1/profile`, RBAC) | **COMPLETED** | `src/config/auth.ts`, `src/middleware/auth.ts`, `src/modules/identity/` |
| **M02** | Onboarding & Consent (profil onboarding + consent terpisah) | **COMPLETED** | `src/modules/identity/`, `src/modules/consent/` |
| **M03** | RIASEC Engine (18 item, autosave, resume, deterministic scorer, retake) | **COMPLETED** *(menunggu approval 18 butir final OD-08)* | `src/modules/riasec/` |
| **M04** | Personalization & Preparation (6 langkah nyata, retry, cache, dashboard) | **COMPLETED** | `src/modules/personalization/` |
| **M05** | Career Intelligence (catalog, provenance, multi-signal, compare, hide, prefs) | **COMPLETED** *(provider ESCO/O*NET siap, kredensial eksternal belum dikonfigurasi)* | `src/modules/career/` |
| **M06** | Skill Gap & Roadmap (unknown ≠ 0, self-reported, bukti proyek, roadmap) | **COMPLETED** | `src/modules/skills/`, `src/modules/roadmap/` |
| **M07** | Learning Hub (resource metadata, license, bookmark, completion) | **COMPLETED** | `src/modules/learning/` |
| **M08** | Interview Orchestrator (sesi 3 & 5 soal terkurasi, pause/resume/recovery) | **COMPLETED** *(menunggu bank soal final OD-09)* | `src/modules/interview/` |
| **M09** | Transcript & Interview Attempts (pisah turns & attempts, edit, idempotency) | **COMPLETED** | `src/modules/interview/` |
| **M10** | Evidence Verification & Deterministic Scoring + AI Client | **COMPLETED** *(menunggu FastAPI AI/ML produksi dari tim AI & approval rubrik OD-09)* | `src/services/ai-service.client.ts`, `src/services/evidence-verifier.ts`, `src/services/deterministic-scorer.ts` |
| **M11** | Report & Progress (rapor berbasis bukti, weak turns, retry, private streak) | **COMPLETED** | `src/modules/reports/`, `src/modules/progress/` |
| **M12** | Settings & Privacy (preferensi a11y/suara, JSON export, delete session/account) | **COMPLETED** | `src/modules/settings/`, `src/modules/privacy/` |
| **M13** | Admin & Content Governance Foundation (RBAC, revisions, audit logs) | **COMPLETED (P0 Foundation)** *(Full Admin CMS UI adalah P2)* | `src/modules/admin/` |
| **M14** | Cache & Reliability (health/ready, request ID, rate limit, redacted logs) | **COMPLETED** | `src/routes/health.ts`, `src/middleware/`, `src/observability/` |

## Penelusuran Acceptance Criteria (AC-01 sampai AC-16)

| AC | Kriteria | Status Verifikasi Backend | Catatan / Blocker Non-Backend |
| :--- | :--- | :--- | :--- |
| **AC-01** | Route terlindungi; user baru melewati onboarding & RIASEC | **VERIFIED** (automated test) | — |
| **AC-02** | RIASEC tersimpan per akun, autosave/resume, versi tercatat | **VERIFIED** (automated test) | 18 butir final masih OD-08 (pakai fixture untuk dev/test) |
| **AC-03** | Hasil minat berlabel eksploratif, bukan psikotes/deterministik | **VERIFIED** (automated test) | — |
| **AC-04** | Career recommendation menyimpan source/freshness/provenance | **VERIFIED** (automated test) | Katalog ESCO/O*NET resmi menunggu kredensial & review lisensi |
| **AC-05** | Interview dapat diselesaikan via voice atau text | **BACKEND VERIFIED** | UI mic/TTS & device matrix diverifikasi bersama Frontend |
| **AC-06** | TTS & mic tidak overlap; error mengembalikan mic ke off | **CONTRACT READY** | State machine audio/mic berjalan di Frontend (manual audio test FE) |
| **AC-07** | Transcript dapat diedit; `transcript_source` & `transcript_edited` tersimpan | **VERIFIED** (automated test) | — |
| **AC-08** | Skor hanya diberikan jika evidence & rubric memadai; quote palsu ditolak; insufficient → `overall_score = null` | **VERIFIED** (unit + integration test) | Menunggu model FastAPI produksi & approval deskriptor OD-09 |
| **AC-09** | Report menampilkan evidence, rubric version, batas evaluasi, feedback | **VERIFIED** (automated test) | — |
| **AC-10** | Offline hanya menampilkan kemampuan lokal yang tersedia | **CONTRACT READY** | IndexedDB/Service Worker diverifikasi di Frontend/PWA |
| **AC-11** | Export JSON, delete session, delete account dapat diverifikasi | **VERIFIED** (automated test) | Retensi backup mengikuti OD-11 |
| **AC-12** | Tidak ada kebocoran antar-akun (cross-account isolation) | **VERIFIED** (automated test User A vs User B) | Shared-device cache clear diverifikasi di Frontend |
| **AC-13** | Seluruh P0 memiliki automated test & manual QA guide | **VERIFIED** (`npm test` 16/16 lulus + `BE_TESTING_GUIDE_ID.md`) | — |
| **AC-14** | Model/data/resource punya provenance, license, version metadata | **VERIFIED** (schema & API response) | Manifest model final menunggu tim AI/ML (OD-05) |
| **AC-15** | Preparation nyata, retryable, dan memakai ulang cache | **VERIFIED** (automated fault-injection + retry + cache hit test) | — |
| **AC-16** | Dashboard hanya menampilkan data nyata akun aktif (empty state jujur) | **VERIFIED** (automated test) | — |
