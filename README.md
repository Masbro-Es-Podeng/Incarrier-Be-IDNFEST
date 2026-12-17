# INKARIER Backend (`incarrier-be`)

Backend modular monolith untuk platform persiapan karier dan latihan wawancara kerja **INKARIER**, dibangun mengikuti **Backend System Blueprint v3.1** dan **PRD v3.0**.

## Stack Teknologi
- **Runtime & Bahasa:** Node.js 22+, TypeScript
- **Web Framework & Validasi:** Hono, Zod
- **Database & ORM:** PostgreSQL, Drizzle ORM
- **Authentication:** Better Auth (Email/Password, Google OAuth opsional, Bearer + Cookie Session)
- **Integrasi AI/ML:** Client HTTP ke layanan eksternal Python FastAPI (`POST /internal/v1/evidence-extractions`) + Backend Evidence Verifier & Deterministic STAR Scorer

## Quickstart (Windows PowerShell)

```powershell
npm install
Copy-Item .env.example .env
npm run db:migrate
npm run db:seed:fixture
npm test
npm run dev
```

## Dokumentasi Lengkap

| Dokumen | Isi |
| :--- | :--- |
| [BE_TESTING_GUIDE_ID.md](BE_TESTING_GUIDE_ID.md) | Panduan pemula menjalankan backend, test otomatis, & tes manual Postman |
| [DATABASE_SETUP.md](DATABASE_SETUP.md) | Panduan setup PostgreSQL, migration, dan seeder |
| [API_DOCUMENTATION.md](API_DOCUMENTATION.md) | Daftar lengkap endpoint API v1 (M01–M13) |
| [AI_ML_INTEGRATION.md](AI_ML_INTEGRATION.md) | Kontrak integrasi Backend ↔ FastAPI AI/ML Service |
| [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) | Status modul M01–M14 & traceability AC-01..AC-16 |
| [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) | Rencana & catatan penyelesaian Phase 0–9 |
| [OPEN_DECISIONS.md](OPEN_DECISIONS.md) | Daftar keputusan produk/psikometrik/legal yang menunggu persetujuan tim |
