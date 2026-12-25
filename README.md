# INKARIER Backend (`incarrier-be`)

Backend API untuk **INKARIER — AI-Powered Interview Preparation Platform**, dibangun dengan Node.js 22+, TypeScript, Hono, PostgreSQL, Drizzle ORM, Better Auth, dan Zod.

## Tujuan Backend

Backend INKARIER menjadi pusat pengelolaan data, autentikasi, privasi, dan orkestrasi alur latihan wawancara kerja:
- Autentikasi, otorisasi, dan manajemen akun/profil pengguna (Better Auth).
- Penyimpanan target pekerjaan dinamis (`interview_targets`) — bebas memilih posisi apa pun, perusahaan (opsional), job description (opsional), level pengalaman, bahasa, dan jenis wawancara.
- Pengelolaan sesi wawancara, giliran percakapan (`turns`), attempt jawaban, dan transkrip hasil review.
- Integrasi aman ke layanan AI/ML eksternal (FastAPI) untuk generasi pertanyaan dan evaluasi jawaban.
- Penyimpanan hasil evaluasi, laporan wawancara, materi pembelajaran persiapan interview, progres nyata, pengaturan aksesibilitas, dan kontrol privasi/consent.

> **Batas Tanggung Jawab:** Backend tidak membuat model AI/ML, tidak menulis prompt AI, dan tidak menghitung skor AI pengganti layanan AI/ML. Frontend menangani UI interview room, kamera/mikrofon, serta tampilan avatar Rina.

## Prasyarat

- Node.js 22+
- PostgreSQL 15+

## Cara Menjalankan (Windows PowerShell)

```powershell
# 1. Install dependencies
npm install

# 2. Salin file environment dan sesuaikan isinya (DATABASE_URL, AUTH_SECRET, dll.)
Copy-Item .env.example .env

# 3. Jalankan migrasi database
npm run db:migrate

# 4. Jalankan server development (default: http://localhost:3000)
npm run dev
```

Alur produk berjalan **tanpa ketergantungan seeder/dummy data** di runtime. Untuk pengujian lokal tanpa service FastAPI AI/ML eksternal, jalankan mock AI server di terminal terpisah:

```powershell
npm run mock:ai
```

## Cek Server

- Liveness: `GET http://localhost:3000/health/live`
- Readiness: `GET http://localhost:3000/health/ready`
- API v1: `GET http://localhost:3000/api/v1`

## Struktur Folder `src/`

- `src/app.ts` — Inisialisasi Hono, CORS, secure headers, rate limit, error handler, dan routing `/api/v1`.
- `src/config/` — Konfigurasi environment (`env.ts`) dan Better Auth (`auth.ts`).
- `src/db/` — Koneksi PostgreSQL (`client.ts`), migrator (`migrate.ts`), schema Drizzle (`schema/`), dan migrasi SQL (`migrations/`).
- `src/middleware/` — `auth.ts`, `guards.ts`, `rate-limit.ts`, `request-id.ts`.
- `src/modules/`:
  - `identity/` — `/me`, `/profile`, `/onboarding`
  - `interview-targets/` — `/interview-targets` (target posisi dinamis)
  - `interview/` — `/interview/sessions`, turns, attempts, transcript, submit & retry evaluasi
  - `reports/` — `/reports`, `/reports/:id`, `/interview/sessions/:id/report`
  - `learning/` — `/learning/path`, `/learning/worlds`, `/learning/lessons`, `/learning/runs`, `/learning/history`, `/learning/continue`, `/learning/progress`, serta endpoint legacy `/learning/units` dan `/learning-resources` untuk kompatibilitas
  - `progress/` — `/progress`, `/progress/summary`, `/dashboard`, `/progress/interviews`, `/progress/learning`, `/progress/activity`
  - `settings/` — `/settings`
  - `consent/` — `/consents`
  - `privacy/` — `/privacy`, `/privacy/export`, delete session, delete account
  - `admin/` — `/admin/*` (governance konten, rubrik, manifest, unit belajar, audit log)
- `src/services/` — `ai-service.client.ts`, `evidence-verifier.ts`, `idempotency.ts`, `audit.ts`, `activity.ts`, `routing-state.ts`, `mailer.ts`.

## Perintah Penting

- `npm run dev` — Jalankan server development (`http://localhost:3000`)
- `npm run build` — Build TypeScript ke `dist/`
- `npm start` — Jalankan server produksi dari `dist/`
- `npm run typecheck` — Cek tipe TypeScript (`tsc --noEmit`)
- `npm test` — Jalankan unit & integration tests (membutuhkan PostgreSQL aktif)
- `npm run db:generate` — Generate migration Drizzle baru
- `npm run db:migrate` — Jalankan migrasi database
- `npm run mock:ai` — Jalankan mock AI service lokal (`http://localhost:8000`)

## Konfigurasi Rate Limiting Terdistribusi (Redis — T-14)

Secara default di environment development/test lokal (ketika `REDIS_URL` kosong), backend menggunakan adapter in-memory eksplisit non-terdistribusi agar pengembangan lokal tidak memerlukan akun Redis eksternal. Untuk deployment multi-instance atau lingkungan kompetisi yang di-hosting, sediakan Redis dan atur variabel server-only berikut pada environment hosting (jangan pernah commit kredensial ke Git):

- `REDIS_URL=redis://<host>:<port>` (atau `rediss://...` untuk TLS)
- `RATE_LIMIT_STORE=auto` (`auto` memakai Redis bila `REDIS_URL` terisi; `memory` ditolak secara fail-closed pada `NODE_ENV=production`)
- `REDIS_CONNECT_TIMEOUT_MS=2000` & `REDIS_COMMAND_TIMEOUT_MS=1500`
- `TRUST_PROXY=false` (ubah ke `true` hanya di belakang reverse proxy terverifikasi agar `X-Forwarded-For` tidak dapat dipalsukan klien)

## Dokumentasi Lengkap

- Daftar endpoint API: [`docs/API_DOCUMENTATION.md`](./docs/API_DOCUMENTATION.md)
- Kontrak integrasi AI/ML: [`docs/AI_ML_INTEGRATION.md`](./docs/AI_ML_INTEGRATION.md)
- Kontrak integrasi Frontend: [`docs/FE_INTEGRATION_CONTRACT.md`](./docs/FE_INTEGRATION_CONTRACT.md)
- Setup PostgreSQL: [`docs/DATABASE_SETUP.md`](./docs/DATABASE_SETUP.md)
- Panduan testing Postman: [`docs/BE_TESTING_GUIDE_ID.md`](./docs/BE_TESTING_GUIDE_ID.md)
