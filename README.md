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

