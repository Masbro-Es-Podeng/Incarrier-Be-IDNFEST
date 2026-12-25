# Panduan Pengujian Backend INKARIER (Windows PowerShell + Postman)

Panduan langkah demi langkah untuk menjalankan dan menguji backend **INKARIER (AI-Powered Interview Preparation Platform)** secara lokal.

---

## 1. Persiapan Project & Database

```powershell
# 1. Install dependencies
npm install

# 2. Salin .env.example menjadi .env dan sesuaikan DATABASE_URL / AUTH_SECRET
Copy-Item .env.example .env

# 3. Jalankan migrasi PostgreSQL
npm run db:migrate
```

Pastikan `.env` memiliki nilai minimal berikut:
```env
NODE_ENV=development
PORT=3000
DATABASE_URL=postgresql://postgres:password_kamu@localhost:5432/inkarier
AUTH_SECRET=rahasia-panjang-minimal-32-karakter-untuk-lokal
AUTH_BASE_URL=http://localhost:3000
AI_SERVICE_BASE_URL=http://localhost:8000
AI_SERVICE_API_KEY=test-ai-key
```

---

## 2. Menjalankan Automated Tests & Build

```powershell
npm run typecheck
npm run build
npm test
```

Test otomatis (`tests/unit.test.ts` & `tests/app.test.ts`) berjalan tanpa memerlukan seeder fixture.

---

## 3. Menjalankan Backend & Mock AI Server untuk Tes Manual Postman

Buka **2 jendela PowerShell** di `e:\incarrier-be`:

- **PowerShell 1 — Backend:** `npm run dev` (`http://localhost:3000`)
- **PowerShell 2 — Mock AI Server (khusus testing lokal):** `npm run mock:ai` (`http://localhost:8000`)

---

## 4. Urutan Tes Manual di Postman

1. **Health Check:** `GET http://localhost:3000/health/ready` → `200 OK` (`status: "ready"`).
2. **Daftar Akun:** `POST http://localhost:3000/api/auth/sign-up/email` dengan `{ "name", "email", "password" }` → salin `token` dan pasang header `Authorization: Bearer <TOKEN>`.
3. **Onboarding & Profil:** `PATCH http://localhost:3000/api/v1/onboarding` dengan `{ "user_category": "fresh_graduate", "experience_level": "beginner", "major": "Informatika", "complete": true }`.
4. **Target Pekerjaan Bebas:** `POST http://localhost:3000/api/v1/interview-targets` dengan `{ "target_role": "Backend Developer", "company_name": "PT Contoh", "job_description": "...", "experience_level": "beginner", "interview_language": "id-ID", "interview_type": "technical" }`.
5. **Buat Sesi Interview:**
   - Dengan AI mock: `POST http://localhost:3000/api/v1/interview/sessions` dengan `{ "interview_target_id": "<TARGET_ID>", "modality": "text", "total_questions": 3, "question_source": "ai" }`.
   - Atau mode deferred (tanpa AI/question_bank): `{ "target_role": "UI/UX Designer", "modality": "text", "total_questions": 3, "question_source": "deferred" }` lalu tambahkan pertanyaan via `POST /api/v1/interview/sessions/<SESSION_ID>/turns`.
6. **Buat Attempt & Submit Evaluasi:**
   - `POST /api/v1/interview/sessions/<SESSION_ID>/turns/<TURN_ID>/attempts` dengan `{ "transcript_text": "...", "transcript_source": "text" }`.
   - `POST /api/v1/interview/attempts/<ATTEMPT_ID>/submit` dengan header wajib `Idempotency-Key: uji-001`.
7. **Selesaikan Sesi & Lihat Laporan:**
   - `POST /api/v1/interview/sessions/<SESSION_ID>/complete`
   - `POST /api/v1/interview/sessions/<SESSION_ID>/evaluate`
   - `GET /api/v1/reports` dan `GET /api/v1/interview/sessions/<SESSION_ID>/report`
8. **Progress & Privacy:**
   - `GET /api/v1/progress` dan `GET /api/v1/dashboard`
   - `GET /api/v1/privacy/export`
   - `DELETE /api/v1/account`
