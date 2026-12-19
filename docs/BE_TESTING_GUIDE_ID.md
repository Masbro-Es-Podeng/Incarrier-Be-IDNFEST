# Panduan Pengujian Backend INKARIER untuk Pemula (Windows PowerShell + Postman)

Panduan ini ditulis langkah demi langkah agar kamu bisa menjalankan dan mengetes seluruh backend INKARIER sendiri di laptop Windows.

---

## 1. Software yang Harus Terinstal

1. **Node.js 22+** — cek di PowerShell:
   ```powershell
   node -v
   ```
2. **PostgreSQL 15+** — pastikan service berjalan:
   ```powershell
   Get-Service postgresql*
   ```
3. **Postman** (atau Thunder Client di VS Code) untuk mengetes API secara manual.

---

## 2. Persiapan Project & Database

Buka PowerShell di folder `e:\incarrier-be`, lalu jalankan berurutan:

```powershell
# 1. Install dependencies (jika belum)
npm install

# 2. Pastikan file .env ada (salin dari .env.example jika belum)
Copy-Item .env.example .env

# 3. Jalankan migration untuk membuat seluruh tabel di PostgreSQL
npm run db:migrate

# 4. Isi data fixture pengembangan (RIASEC 18 item, karier, skill, materi, bank soal, rubrik test)
npm run db:seed:fixture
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

## 3. Menjalankan Automated Tests

Untuk memastikan semua modul berjalan benar secara otomatis (unit test + end-to-end database test):

```powershell
npm run typecheck
npm test
```

**Expected result:**
- `tsc --noEmit` selesai tanpa error.
- `Test Files  2 passed (2)` dan `Tests  16 passed (16)`.

---

## 4. Menjalankan Backend & Mock AI Server untuk Tes Manual Postman

Buka **2 jendela PowerShell** di `e:\incarrier-be`:

- **PowerShell 1 — Jalankan Backend:**
  ```powershell
  npm run dev
  ```
  Tunggu muncul log server aktif di `http://localhost:3000`.

- **PowerShell 2 — Jalankan Mock AI Server (khusus testing lokal sebelum FastAPI temanmu siap):**
  ```powershell
  npm run mock:ai
  ```
  Tunggu muncul `[MOCK AI SERVER - TESTING ONLY] Listening on http://localhost:8000`.

---

## 5. Urutan Tes Manual di Postman (Step-by-Step)

### Langkah A — Cek Server Sehat
- **Method & URL:** `GET http://localhost:3000/health/ready`
- **Expected Response (`200 OK`):** `{ "status": "ready", ... }`

### Langkah B — Daftar Akun Baru
- **Method & URL:** `POST http://localhost:3000/api/auth/sign-up/email`
- **Headers:** `Content-Type: application/json`
- **Body (raw JSON):**
  ```json
  {
    "name": "Azka Pemula",
    "email": "azka.test@example.com",
    "password": "Password123!"
  }
  ```
- **Expected Response (`200 OK`):** Mengembalikan `user` dan `token`.
- **PENTING:** Salin nilai `token` dari response! Untuk semua request berikutnya, pasang header:
  ```
  Authorization: Bearer <TOKEN_KAMU>
  ```

### Langkah C — Cek `/api/v1/me`
- **Method & URL:** `GET http://localhost:3000/api/v1/me`
- **Headers:** `Authorization: Bearer <TOKEN_KAMU>`
- **Expected Response (`200 OK`):** `data.routing.next_step` bernilai `"onboarding"`.

### Langkah D — Selesaikan Onboarding
- **Method & URL:** `PATCH http://localhost:3000/api/v1/onboarding`
- **Headers:** `Authorization: Bearer <TOKEN_KAMU>`, `Content-Type: application/json`
- **Body:**
  ```json
  {
    "user_category": "fresh_graduate",
    "experience_level": "beginner",
    "education_context": "S1 Informatika",
    "field_of_interest": ["backend", "api"],
    "target_role": "Backend Developer",
    "career_goals": "Ingin siap wawancara Backend Developer",
    "complete": true
  }
  ```
- **Expected Response (`200 OK`):** Profil terupdate dan `onboarding_completed_at` terisi.

### Langkah E — Catat Consent Mikrofon
- **Method & URL:** `POST http://localhost:3000/api/v1/consents`
- **Headers:** `Authorization: Bearer <TOKEN_KAMU>`, `Content-Type: application/json`
- **Body:**
  ```json
  {
    "consent_type": "microphone",
    "granted": true,
    "policy_version": "v1"
  }
  ```
- **Expected Response (`201 Created`)**.

### Langkah F — Ambil & Submit RIASEC 18 Item
1. `GET http://localhost:3000/api/v1/assessments/riasec` → Salin `instrument.version` (`riasec-fixture-v1`) dan 18 `id` di array `items`.
2. Autosave sebagian: `PUT http://localhost:3000/api/v1/assessments/riasec/draft` dengan body `{ "instrument_version": "riasec-fixture-v1", "answers": { "<id1>": 5, "<id2>": 4 } }`.
3. Submit lengkap 18 item: `POST http://localhost:3000/api/v1/assessments/riasec/submit` dengan 18 pasangan `"<itemId>": 1..5`.
- **Expected Response (`201 Created`):** Mengembalikan `scores` (R, I, A, S, E, C), `top_code`, `exploratory: true`.

### Langkah G — Personalization & Dashboard
1. `POST http://localhost:3000/api/v1/personalization/prepare` → `201 Created`, 6 steps semuanya `completed`.
2. Panggil `POST http://localhost:3000/api/v1/personalization/prepare` sekali lagi → `200 OK` dengan `cached: true`.
3. `GET http://localhost:3000/api/v1/dashboard` → `200 OK`, menampilkan profil, rekomendasi, dan `interview_summary.total_sessions: 0`.

### Langkah H — Career, Skill, Roadmap & Learning Hub
1. `GET http://localhost:3000/api/v1/careers`
2. `PUT http://localhost:3000/api/v1/profile/target-careers` dengan body `{ "career_slugs": ["backend-developer"], "primary_slug": "backend-developer" }`
3. `GET http://localhost:3000/api/v1/skill-profile` → pastikan skill baru berstatus `"unknown"` dan `self_rating: null`.
4. `GET http://localhost:3000/api/v1/roadmap`
5. `GET http://localhost:3000/api/v1/learning-resources`

### Langkah I — Buat Sesi Interview, Edit Transkrip, Submit Evaluasi & Lihat Rapor
1. **Buat sesi 3 pertanyaan:**
   - `POST http://localhost:3000/api/v1/interview/sessions`
   - Body:
     ```json
     {
       "career_slug": "backend-developer",
       "target_role": "Backend Developer",
       "experience_level": "beginner",
       "locale": "id-ID",
       "modality": "text",
       "total_questions": 3
     }
     ```
   - Salin `data.session.id` (`<SESSION_ID>`) dan `data.turns[0].id` (`<TURN_ID>`).

2. **Buat attempt jawaban:**
   - `POST http://localhost:3000/api/v1/interview/sessions/<SESSION_ID>/turns/<TURN_ID>/attempts`
   - Body:
     ```json
     {
       "transcript_text": "Saat mengerjakan proyek tugas akhir kampus, endpoint pendaftaran mengalami error 500 ketika banyak mahasiswa mendaftar bersamaan. Tugas saya sebagai backend developer adalah mencari akar masalah dan memperbaikinya sebelum demo. Saya memeriksa log PostgreSQL, menambahkan composite index pada kolom email, dan menambahkan validasi Zod. Hasilnya error 500 hilang dan waktu respons turun di bawah 100ms.",
       "transcript_source": "text"
     }
     ```
   - Salin `data.id` (`<ATTEMPT_ID>`).

3. **Submit untuk evaluasi (WAJIB header `Idempotency-Key`):**
   - `POST http://localhost:3000/api/v1/interview/attempts/<ATTEMPT_ID>/submit`
   - Headers:
     - `Authorization: Bearer <TOKEN_KAMU>`
     - `Idempotency-Key: uji-submit-001`
   - **Expected Response (`201 Created`):** `status: "SUFFICIENT"`, `overall_score` berupa angka 0–100, dan `evidence_quotes` berisi kutipan persis dari transkrip!

4. **Uji kutipan palsu ditolak:** Buat attempt baru dengan teks diawali `[[MOCK_FAKE_QUOTE]] ` lalu submit dengan `Idempotency-Key` baru → **Expected:** `status: "INSUFFICIENT_EVIDENCE"`, `overall_score: null`, `rejected_evidence_count > 0`.

5. **Lihat Rapor & Progres:**
   - `GET http://localhost:3000/api/v1/interview/sessions/<SESSION_ID>/report`
   - `GET http://localhost:3000/api/v1/progress`

### Langkah J — Export Data & Hapus Akun (Privacy)
1. `GET http://localhost:3000/api/v1/privacy/export` → `200 OK` berisi seluruh data akun dalam JSON.
2. `DELETE http://localhost:3000/api/v1/account` → `200 OK`, akun dan seluruh data terkait terhapus.

---

## 6. Cara Memperbaiki Error Umum

| Error | Penyebab | Cara Memperbaiki |
| :--- | :--- | :--- |
| `401 UNAUTHORIZED` | Header `Authorization: Bearer <token>` lupa dipasang atau salah | Login ulang di `/api/auth/sign-in/email` dan salin token baru |
| `400 IDEMPOTENCY_KEY_REQUIRED` | Submit evaluasi tanpa header `Idempotency-Key` | Tambahkan header `Idempotency-Key: unik-123` di Postman |
| `409 IDEMPOTENCY_CONFLICT` | `Idempotency-Key` yang sama dipakai ulang setelah transkrip diubah | Gunakan nilai `Idempotency-Key` baru untuk payload baru |
| `503 AI_SERVICE_UNREACHABLE` | Mock AI Server / FastAPI belum berjalan | Jalankan `npm run mock:ai` di terminal terpisah |
| `503 RIASEC_INSTRUMENT_UNAVAILABLE` | Fixture database belum di-seed | Jalankan `npm run db:seed:fixture` |
| `ECONNREFUSED 127.0.0.1:5432` | PostgreSQL belum menyala | Nyalakan service PostgreSQL di Windows Services |
