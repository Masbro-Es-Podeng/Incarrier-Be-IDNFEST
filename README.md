# InCarrier Backend (`incarrier-be`)

Backend API untuk **InCarrier — AI-Powered Interview Preparation Platform**, dibangun dengan Node.js 22+, TypeScript, Hono, PostgreSQL, Drizzle ORM, Better Auth, dan Zod.

## Tujuan Backend

Backend InCarrier menjadi pusat pengelolaan data, autentikasi, privasi, dan orkestrasi alur latihan wawancara kerja:
- Autentikasi, otorisasi, dan manajemen akun/profil pengguna (Better Auth).
- Penyimpanan target pekerjaan dinamis (`interview_targets`) — bebas memilih posisi apa pun, perusahaan (opsional), job description (opsional), level pengalaman, bahasa, dan jenis wawancara.
- Pengelolaan sesi wawancara, giliran percakapan (`turns`), attempt jawaban, dan transkrip hasil review.
- Integrasi aman ke layanan AI/ML eksternal (FastAPI) untuk generasi pertanyaan dan evaluasi jawaban.
- Penyimpanan hasil evaluasi, laporan, coaching, Personalized Learning Path, progres nyata, pengaturan aksesibilitas, dan kontrol privasi/consent.

> **Batas Tanggung Jawab:** Backend tidak membuat model AI/ML, tidak menulis prompt AI, dan tidak menghitung skor AI pengganti layanan AI/ML. Frontend menangani UI interview room, kamera/mikrofon, serta tampilan avatar Rina.

## Prasyarat

- Node.js 22+
- PostgreSQL 15+ (buat database `inkarier`, dan `inkarier_test` untuk test)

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
  - `learning/` — `/learning/path`, `/learning/history`, `/learning/progress`
  - `progress/` — `/progress`, `/progress/summary`, `/dashboard`, `/progress/interviews`, `/progress/learning`, `/progress/activity`
  - `settings/` — `/settings`
  - `consent/` — `/consents`
  - `privacy/` — `/privacy`, `/privacy/export`, delete session, delete account
  - `admin/` — `/admin/*` (rubrik, manifest model, audit log)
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

## Variabel Environment

| Variabel | Keterangan |
| --- | --- |
| `NODE_ENV`, `PORT`, `APP_TIMEZONE` | Runtime (default port 3000) |
| `CORS_ORIGINS` | Origin frontend yang diizinkan, mis. `http://localhost:5173` |
| `DATABASE_URL` | Koneksi PostgreSQL |
| `TEST_DATABASE_URL` | Database khusus test (terpisah dari database utama) |
| `AUTH_SECRET`, `AUTH_BASE_URL`, `AUTH_COOKIE_SAME_SITE` | Sesi Better Auth |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Login Google (wajib di production) |
| `AI_SERVICE_BASE_URL`, `AI_SERVICE_API_KEY` | Layanan AI; key harus sama dengan `INTERNAL_API_KEY` di service AI |
| `AI_SERVICE_TIMEOUT_MS`, `AI_SERVICE_MAX_RETRIES`, `AI_SERVICE_RETRY_BASE_DELAY_MS` | Perilaku pemanggilan AI. Timeout harus lebih besar dari `LLM_TIMEOUT_SECONDS` di AI |
| `REDIS_URL`, `RATE_LIMIT_*`, `TRUST_PROXY` | Rate limiting (lihat di atas) |
| `LOG_LEVEL` | `debug`, `info`, `warn`, `error`, `silent` |

## Endpoint Utama (`/api/v1`)

| Area | Endpoint |
| --- | --- |
| Auth | `/api/auth/*` (Better Auth, Google OAuth, cookie sesi) |
| Akun | `GET /me`, `GET/PATCH /profile`, `GET/PATCH /onboarding`, `GET/PATCH /settings` |
| Target | `GET/POST /interview-targets`, `GET/PATCH/DELETE /interview-targets/:id` |
| Wawancara | `GET/POST /interview/sessions`, `POST /interview/sessions/:id/{start,next-question,pause,resume,complete,cancel,evaluate}` |
| Jawaban | `POST /interview/sessions/:id/turns/:turnId/{attempts,realtime-assessment}`, `PATCH /interview/attempts/:id/transcript`, `POST /interview/attempts/:id/{submit,retry}`, `GET /interview/attempts/:id/evaluation` |
| Laporan & coaching | `GET /reports`, `GET /reports/:id`, `GET /interview/sessions/:id/{report,coaching}`, `POST /interview/sessions/:id/coaching/{review,summary,instructor}` |
| Learning Path | `GET /learning/path`, `POST /learning/path/generate`, `GET /learning/path/modules/:moduleId`, `POST .../attempts`, `GET /learning/{history,progress}` |
| Progres | `GET /progress`, `/progress/{summary,interviews,learning,activity,tracking}`, `GET /dashboard` |
| Privasi & consent | `GET /privacy`, `/privacy/export`, `DELETE /interview/sessions/:id`, `DELETE /account`, `GET/POST /consents`, `POST /consents/:idOrType/revoke` |
| Admin (peran admin/editor) | `/admin/{rubrics,model-manifests,audit-logs}` |

Bentuk request/response lengkap ada di kontrak API.

## Keamanan

- Identitas pengguna diambil dari sesi server, bukan dari body request; setiap resource diperiksa kepemilikannya.
- Mutasi diverifikasi terhadap origin yang diizinkan (CSRF), dengan secure headers, batas body 1 MB, dan rate limit.
- Layanan AI hanya dipanggil dari backend memakai internal API key. Kunci jawaban tes tidak dikirim ke browser.
- Input dan respons AI divalidasi dengan Zod.

## Dokumentasi

- [Arsitektur](./docs/ARCHITECTURE.md)
- [Kontrak API FE ↔ BE ↔ AI](./docs/API_CONTRACT.md)
- [Auth dan keamanan](./docs/AUTH_SECURITY.md)
- [Keputusan desain](./docs/DECISIONS.md)
- [PRD](./docs/PRD.md)
