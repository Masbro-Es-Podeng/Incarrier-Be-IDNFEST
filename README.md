# INKARIER Backend (`incarrier-be`)

Backend API untuk platform persiapan karier dan latihan wawancara kerja **INKARIER**, dibangun dengan Node.js, TypeScript, Hono, PostgreSQL, Drizzle ORM, dan Better Auth.

## Prasyarat

- Node.js 22+
- PostgreSQL

## Cara Menjalankan (Windows PowerShell)

```powershell
# 1. Install dependencies
npm install

# 2. Salin file environment dan sesuaikan isinya (DATABASE_URL, AUTH_SECRET, dll.)
Copy-Item .env.example .env

# 3. Jalankan migrasi database
npm run db:migrate

# 4. Isi data awal (fixture untuk development/testing)
npm run db:seed:fixture

# 5. Jalankan server development (default: http://localhost:3000)
npm run dev
```

Untuk mencoba alur evaluasi wawancara secara lokal tanpa service AI/ML eksternal, jalankan mock AI server di terminal terpisah:

```powershell
npm run mock:ai
```

## Cek Server

- Liveness: `GET http://localhost:3000/health/live`
- Readiness: `GET http://localhost:3000/health/ready`
- API v1: `GET http://localhost:3000/api/v1`

## Perintah Penting

- `npm run dev` — Jalankan server development (`http://localhost:3000`)
- `npm run build` — Build TypeScript ke `dist/`
- `npm start` — Jalankan server produksi dari `dist/`
- `npm run typecheck` — Cek tipe TypeScript
- `npm test` — Jalankan semua test (membutuhkan PostgreSQL aktif)
- `npm run db:migrate` — Jalankan migrasi database
- `npm run db:seed` — Seed data master minimal (tanpa fixture)
- `npm run db:seed:fixture` — Seed data fixture untuk development & test
- `npm run mock:ai` — Jalankan mock AI service lokal (`http://localhost:8000`)

## Dokumentasi Lengkap

- Daftar endpoint API: [`docs/API_DOCUMENTATION.md`](./docs/API_DOCUMENTATION.md)
- Panduan setup & testing Postman: [`docs/BE_TESTING_GUIDE_ID.md`](./docs/BE_TESTING_GUIDE_ID.md)
- Setup PostgreSQL: [`docs/DATABASE_SETUP.md`](./docs/DATABASE_SETUP.md)
- Kontrak integrasi AI/ML: [`docs/AI_ML_INTEGRATION.md`](./docs/AI_ML_INTEGRATION.md)
- Kontrak integrasi Frontend: [`docs/FE_INTEGRATION_CONTRACT.md`](./docs/FE_INTEGRATION_CONTRACT.md)
