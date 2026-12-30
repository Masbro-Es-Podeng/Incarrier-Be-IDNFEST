# InCarrier Backend (`incarrier-be`)

Backend API untuk **InCarrier — AI-Powered Interview Preparation Platform**, dibangun dengan Node.js 22+, TypeScript, Hono, PostgreSQL, Drizzle ORM, Better Auth, ioredis, dan Zod.

- **Link Produksi:** https://inkarier.nusagarudastudio.com/

## Fitur Utama

Berdasarkan implementasi kode saat ini:

- **Autentikasi & Akun:** Better Auth dengan Google OAuth-only untuk login/registrasi browser (`/api/auth/*`), cookie sesi HTTP-only, profil pengguna, dan alur onboarding (`/api/v1/me`, `/profile`, `/onboarding`).
- **Target Wawancara Dinamis:** Pengguna dapat membuat, mengubah, dan menghapus target posisi kerja apa pun (`/api/v1/interview-targets`) tanpa bergantung pada katalog statis.
- **Sesi Wawancara Adaptif:** Pengelolaan sesi, giliran percakapan (`turns`), attempt jawaban, penilaian real-time, transkrip, submit & retry evaluasi, serta evaluasi akhir sesi melalui layanan AI eksternal (`/api/v1/interview/*`).
- **Proxy Suara (Speech TTS & STT):** Endpoint `POST /api/v1/speech/tts` (sintesis suara, batas 60 req/window) dan `POST /api/v1/speech/stt` (transkripsi audio `multipart/form-data` hingga 10 MB, batas 30 req/window) yang meneruskan permintaan ke layanan AI.
- **Laporan & Coaching:** Daftar/detail laporan sesi, coaching review, ringkasan, dan catatan instruktur (`/api/v1/reports/*`, `/api/v1/interview/sessions/:id/{report,coaching}`).
- **Personalized Learning Path:** Generasi jalur belajar dari bukti hasil wawancara yang telah dievaluasi, detail modul, pengerjaan tes modul, riwayat, dan progres belajar (`/api/v1/learning/*`).
- **Progres & Dashboard:** Ringkasan progres, dashboard, riwayat wawancara, belajar, aktivitas, dan tracking (`/api/v1/progress/*`, `/api/v1/dashboard`).
- **Pengaturan, Consent, & Privasi:** Preferensi pengguna (`/api/v1/settings`), manajemen persetujuan (`/api/v1/consents`), ringkasan & ekspor data privasi, hapus sesi, dan hapus akun (`/api/v1/privacy/*`, `DELETE /api/v1/account`).
- **Tata Kelola Admin:** Manajemen rubrik, manifest model, dan audit log untuk peran `admin`/`editor` (`/api/v1/admin/*`).
- **Keamanan & Keandalan:** Validasi input/respons dengan Zod, CSRF Origin check untuk mutasi, secure headers, batas body 1 MB (khusus `/api/v1/speech/stt` hingga 10 MB), idempotency, structured logging, dan rate limiting terdistribusi berbasis Redis (`ioredis`) atau adapter memory untuk development/test lokal.

> **Batas Tanggung Jawab:** Backend tidak membuat model AI/ML, tidak menulis prompt AI, dan tidak menghitung skor AI pengganti layanan AI/ML. Frontend menangani UI interview room, kamera/mikrofon, dan interaksi pengguna.

## Hubungan FE ↔ BE ↔ AI

- **Frontend (FE) ↔ Backend (BE):** Browser berkomunikasi dengan BE melalui `/api/auth/*` dan `/api/v1/*` menggunakan cookie sesi (dengan validasi CORS dan CSRF Origin). FE tidak pernah memanggil layanan AI secara langsung dan tidak menyimpan kunci API internal AI.
- **Backend (BE) ↔ Layanan AI (FastAPI):** BE bertindak sebagai orkestrator sekaligus proxy aman ke layanan AI eksternal memakai `AI_SERVICE_BASE_URL` dan `AI_SERVICE_API_KEY` (di sisi layanan AI berupa internal API key) untuk generasi pertanyaan, evaluasi jawaban, coaching, learning path, serta speech TTS/STT.
- **Backend (BE) ↔ PostgreSQL & Redis:** BE menyimpan seluruh data pengguna, sesi wawancara, transkrip, evaluasi, laporan, learning path, consent, dan audit log di PostgreSQL (melalui Drizzle ORM), serta state rate limiter di Redis pada lingkungan produksi/multi-instance.

## Tech Stack

- **Runtime & Bahasa:** Node.js (`>=22`), TypeScript (`5.8`, ESM)
- **Web Framework:** Hono (`@hono/node-server`)
- **Database & ORM:** PostgreSQL (`pg`), Drizzle ORM (`drizzle-orm`, `drizzle-kit`)
- **Autentikasi:** Better Auth (`better-auth`, Google OAuth)
- **Rate Limiting / Cache:** Redis (`ioredis`) dengan fallback memory adapter untuk development/test lokal
- **Validasi:** Zod (`zod`)
- **Pengujian & Dev Tools:** Vitest (`vitest`), `tsx`

## Struktur Folder

Struktur aktual repository saat ini:

```text
incarrier-be/
├── .env.example                    # Template variabel environment
├── .gitignore
├── Dockerfile                      # Container build & runtime produksi
├── README.md
├── drizzle.config.ts               # Konfigurasi Drizzle Kit (schema & migrations)
├── package.json
├── package-lock.json
├── tsconfig.json
├── vitest.config.ts
├── docs/
│   ├── API_CONTRACT.md             # Kontrak API FE ↔ BE ↔ AI
│   ├── ARCHITECTURE.md             # Arsitektur & desain sistem
│   ├── AUTH_SECURITY.md            # Desain autentikasi & keamanan
│   ├── DECISIONS.md                # Architecture Decision Records (ADR)
│   └── PRD.md                      # Product Requirements Document
├── src/
│   ├── app.ts                      # Inisialisasi Hono, CORS, secure headers, body limit, CSRF, rate limit, error handler, mounting routes
│   ├── index.ts                    # Entrypoint export app
│   ├── server.ts                   # Server HTTP Node (@hono/node-server)
│   ├── config/
│   │   ├── auth.ts                 # Konfigurasi Better Auth (Google OAuth & cookie session)
│   │   └── env.ts                  # Validasi environment variable dengan Zod
│   ├── db/
│   │   ├── client.ts               # Pool koneksi PostgreSQL & instance Drizzle
│   │   ├── migrate.ts              # Runner migrasi SQL Drizzle
│   │   ├── migrations/             # Migrasi SQL (0000–0005) & folder meta/ (_journal.json, snapshot)
│   │   ├── schema/
│   │   │   ├── auth.ts
│   │   │   ├── enums.ts
│   │   │   ├── governance.ts
│   │   │   ├── index.ts
│   │   │   ├── interview.ts
│   │   │   ├── learning.ts
│   │   │   └── profile.ts
│   │   └── seed/
│   │       ├── promote-admin.ts
│   │       └── seed.ts
│   ├── lib/
│   │   ├── crypto.ts
│   │   ├── errors.ts
│   │   ├── http.ts
│   │   └── math.ts
│   ├── middleware/
│   │   ├── auth.ts
│   │   ├── guards.ts
│   │   ├── rate-limit.ts
│   │   └── request-id.ts
│   ├── modules/
│   │   ├── admin/                  # routes.ts
│   │   ├── consent/                # routes.ts
│   │   ├── identity/               # routes.ts, service.ts, repository.ts, schemas.ts
│   │   ├── interview/              # routes.ts, service.ts, repository.ts, schemas.ts, realtime.ts
│   │   ├── interview-targets/      # routes.ts, service.ts, repository.ts, schemas.ts
│   │   ├── learning/               # routes.ts, service.ts, schemas.ts
│   │   ├── privacy/                # routes.ts
│   │   ├── progress/               # routes.ts
│   │   ├── reports/                # routes.ts, coaching.ts
│   │   ├── settings/               # routes.ts
│   │   └── speech/                 # routes.ts (proxy TTS & STT)
│   ├── observability/
│   │   └── logger.ts               # Structured logger
│   ├── routes/
│   │   └── health.ts               # /health/live dan /health/ready
│   ├── services/
│   │   ├── activity.ts
│   │   ├── ai-service.client.ts
│   │   ├── audit.ts
│   │   ├── evidence-verifier.ts
│   │   ├── idempotency.ts
│   │   └── routing-state.ts
│   └── types/
│       └── app.ts                  # Tipe AppEnv Hono
└── tests/
    ├── app.test.ts                 # Integration test utama (memerlukan PostgreSQL lokal)
    ├── speech.test.ts              # Test route /api/v1/speech/*
    ├── unit.test.ts                # Unit test (termasuk rate limiter Redis)
    ├── mock-ai-server.ts           # Mock AI server untuk pengujian lokal
    └── mock-redis-server.ts        # Mock Redis server untuk pengujian lokal
```

## Variabel Environment

Nama variabel berdasarkan `src/config/env.ts` dan `.env.example` (jangan pernah commit nilai rahasia ke Git):

| Kategori | Nama Variabel | Keterangan |
| --- | --- | --- |
| Runtime | `NODE_ENV`, `PORT`, `APP_TIMEZONE`, `CORS_ORIGINS`, `LOG_LEVEL` | Konfigurasi runtime server, origin frontend yang diizinkan, dan level log (`debug`/`info`/`warn`/`error`/`silent`) |
| Database | `DATABASE_URL`, `TEST_DATABASE_URL` | Koneksi PostgreSQL utama dan database khusus test lokal |
| Autentikasi | `AUTH_SECRET`, `AUTH_BASE_URL`, `AUTH_COOKIE_SAME_SITE`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Konfigurasi sesi Better Auth dan Google OAuth (wajib di produksi, fail-closed) |
| Email / Verifikasi | `AUTH_REQUIRE_EMAIL_VERIFICATION`, `EMAIL_DELIVERY` | Opsional; `EMAIL_DELIVERY` (`dev_outbox` / `disabled`) dilaporkan pada endpoint `/health/ready` |
| Layanan AI | `AI_SERVICE_BASE_URL`, `AI_SERVICE_API_KEY`, `AI_SERVICE_TIMEOUT_MS`, `AI_SERVICE_MAX_RETRIES`, `AI_SERVICE_RETRY_BASE_DELAY_MS` | Konfigurasi pemanggilan layanan AI FastAPI (wajib di produksi, fail-closed) |
| Rate Limit & Redis | `RATE_LIMIT_STORE`, `RATE_LIMIT_KEY_PREFIX`, `REDIS_URL`, `REDIS_CONNECT_TIMEOUT_MS`, `REDIS_COMMAND_TIMEOUT_MS`, `TRUST_PROXY`, `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX`, `AUTH_RATE_LIMIT_MAX`, `EVALUATION_RATE_LIMIT_MAX` | Pengaturan rate limiting; `RATE_LIMIT_STORE=memory` ditolak pada `NODE_ENV=production` |

## Prasyarat & Cara Menjalankan (Windows PowerShell)

Prasyarat:
- Node.js `>=22`
- PostgreSQL lokal (buat database untuk pengembangan, misalnya `inkarier`, dan database terpisah untuk pengujian seperti `inkarier_test`)

```powershell
# 1. Pasang dependencies
npm ci

# 2. Salin template environment dan isi konfigurasi lokal Anda
Copy-Item .env.example .env

# 3. Jalankan migrasi database
npm run db:migrate

# 4. Jalankan server development (default http://localhost:3000)
npm run dev
```

Untuk pengujian lokal tanpa layanan FastAPI AI eksternal, jalankan mock AI server di terminal terpisah:

```powershell
npm run mock:ai
```

### Cek Server

- Liveness: `GET http://localhost:3000/health/live`
- Readiness: `GET http://localhost:3000/health/ready` (memeriksa koneksi database, status rate limiter Redis/memory, status `/health` layanan AI, dan `EMAIL_DELIVERY`)
- Root API v1: `GET http://localhost:3000/api/v1`

### Konfigurasi Rate Limiting & Aturan Produksi (Fail-Closed)

- Secara default di development/test lokal (saat `REDIS_URL` kosong), rate limiter memakai adapter in-memory (`memory`).
- Pada `NODE_ENV=production`, `src/config/env.ts` memberlakukan validasi fail-closed:
  - `AUTH_SECRET` wajib minimal 32 karakter dan `AUTH_BASE_URL` wajib menggunakan `https://`.
  - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `AI_SERVICE_BASE_URL`, dan `AI_SERVICE_API_KEY` wajib terisi.
  - `RATE_LIMIT_STORE=memory` ditolak; gunakan Redis (`REDIS_URL` dengan skema `redis://` atau `rediss://`).
  - `TRUST_PROXY=true` hanya boleh diaktifkan di belakang reverse proxy terverifikasi agar header `X-Forwarded-For` tidak dapat dipalsukan.

## Build, Typecheck, & Test

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Menjalankan server development dengan `tsx watch` |
| `npm run typecheck` | Mengecek tipe TypeScript (`tsc --noEmit`) |
| `npm run build` | Kompilasi TypeScript ke folder `dist/` (`tsc -p tsconfig.json`) |
| `npm start` | Menjalankan hasil build produksi (`node dist/server.js`) |
| `npm test` | Menjalankan seluruh test suite Vitest (`vitest run`, memerlukan PostgreSQL test lokal) |
| `npm run test:watch` | Menjalankan Vitest dalam mode watch |
| `npm run db:migrate` | Menjalankan migrasi Drizzle ke database |
| `npm run db:generate` | Membuat file migrasi Drizzle baru dari perubahan schema |
| `npm run db:seed` | Menjalankan script seed (`src/db/seed/seed.ts`) |
| `npm run admin:promote` | Mempromosikan pengguna menjadi admin (`src/db/seed/promote-admin.ts`) |
| `npm run mock:ai` | Menjalankan mock AI server lokal (`tests/mock-ai-server.ts`) |

## Daftar Endpoint

Diambil langsung dari `src/app.ts`, `src/routes/health.ts`, dan `src/modules/*/routes.ts`:

| Area | Endpoint |
| --- | --- |
| Health & Root | `GET /health/live`, `GET /health/ready`, `GET /api/v1` |
| Auth | `GET/POST /api/auth/*` (Better Auth — Google OAuth & cookie session) |
| Identity | `GET /api/v1/me`, `GET/PATCH /api/v1/profile`, `GET/PATCH /api/v1/onboarding` |
| Settings | `GET/PATCH /api/v1/settings` |
| Consent | `GET/POST /api/v1/consents`, `POST /api/v1/consents/:idOrType/revoke` |
| Privacy | `GET /api/v1/privacy`, `GET /api/v1/privacy/export`, `DELETE /api/v1/interview/sessions/:id`, `DELETE /api/v1/account` |
| Interview Targets | `GET/POST /api/v1/interview-targets`, `GET/PATCH/DELETE /api/v1/interview-targets/:id` |
| Interview | `GET/POST /api/v1/interview/sessions`, `GET /api/v1/interview/sessions/active`, `GET /api/v1/interview/sessions/:id`, `POST /api/v1/interview/sessions/:id/{start,next-question,pause,resume,complete,cancel,evaluate}`, `GET/POST /api/v1/interview/sessions/:id/turns`, `POST /api/v1/interview/sessions/:id/turns/:turnId/{realtime-assessment,attempts}`, `PATCH /api/v1/interview/attempts/:attemptId/transcript`, `POST /api/v1/interview/attempts/:attemptId/{submit,retry}`, `GET /api/v1/interview/attempts/:attemptId/evaluation` |
| Speech | `POST /api/v1/speech/tts`, `POST /api/v1/speech/stt` |
| Reports & Coaching | `GET /api/v1/reports`, `GET /api/v1/reports/:id`, `GET /api/v1/interview/sessions/:id/{report,coaching}`, `POST /api/v1/interview/sessions/:id/coaching/{review,summary,instructor}` |
| Learning Path | `GET /api/v1/learning/path`, `POST /api/v1/learning/path/generate`, `GET /api/v1/learning/path/modules/:moduleId`, `POST /api/v1/learning/path/modules/:moduleId/attempts`, `GET /api/v1/learning/{history,progress}` |
| Progress | `GET /api/v1/progress`, `GET /api/v1/progress/{summary,interviews,learning,activity,tracking}`, `GET /api/v1/dashboard` |
| Admin (`admin`/`editor`) | `GET /api/v1/admin/rubrics`, `PATCH /api/v1/admin/rubrics/:version` (`admin`), `GET /api/v1/admin/model-manifests`, `GET /api/v1/admin/audit-logs` (`admin`) |

## Keamanan

- Identitas pengguna selalu diambil dari sesi server Better Auth (`requireAuth`), bukan dari body request; kepemilikan resource diperiksa pada setiap operasi.
- Permintaan mutasi (`POST`, `PUT`, `PATCH`, `DELETE`) pada `/api/v1/*` diverifikasi terhadap header `Origin` yang diizinkan di `CORS_ORIGINS` (perlindungan CSRF), dilengkapi `secureHeaders()`.
- Batas ukuran body API default adalah `1 MB`; khusus `POST /api/v1/speech/stt` memiliki batas tersendiri hingga `10 MB` untuk upload audio multipart.
- Rate limit diterapkan secara berlapis untuk bucket `api`, `auth`, evaluasi/learning AI, serta `speech_tts` (60/window) dan `speech_stt` (30/window).
- Seluruh input request dan respons dari layanan AI divalidasi dengan Zod. Layanan AI hanya dipanggil dari sisi server memakai `AI_SERVICE_API_KEY`.

## Dokumentasi Tambahan

- [Arsitektur](./docs/ARCHITECTURE.md)
- [Kontrak API FE ↔ BE ↔ AI](./docs/API_CONTRACT.md)
- [Auth dan Keamanan](./docs/AUTH_SECURITY.md)
- [Keputusan Desain](./docs/DECISIONS.md)
- [PRD](./docs/PRD.md)
