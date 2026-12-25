# Panduan Setup Database PostgreSQL (Windows PowerShell)

Backend INKARIER menggunakan **PostgreSQL** dengan **Drizzle ORM**.

## 1. Pastikan PostgreSQL Terinstal & Berjalan

1. Instal PostgreSQL 15+ (atau 16/17) dari [postgresql.org](https://www.postgresql.org/download/windows/).
2. Cek apakah service PostgreSQL aktif di PowerShell:
   ```powershell
   Get-Service postgresql*
   ```
   Pastikan statusnya `Running`.

## 2. Buat Database `inkarier`

```powershell
psql -U postgres -c "CREATE DATABASE inkarier;"
```

## 3. Atur `DATABASE_URL` di `.env`

```powershell
Copy-Item .env.example .env
```

Isi `DATABASE_URL` sesuai kredensial PostgreSQL lokal Anda:

```env
DATABASE_URL=postgresql://postgres:password_kamu@localhost:5432/inkarier
```

## 4. Jalankan Migration

```powershell
npm run db:migrate
```

> **Catatan:** Aplikasi dan seluruh alur produk **tidak bergantung** pada script seeder untuk berjalan. Jika database masih kosong, API akan mengembalikan empty state yang valid (`[]` / `null` / `total: 0`).
>
> Script utilitas opsional:
> - `npm run db:seed` — Mengisi master metadata governance minimal (`rubric_versions`, `model_manifests`).
> - `npm run admin:promote -- emailkamu@example.com admin` — Mempromosikan akun terdaftar menjadi `admin`.

## 5. Daftar Tabel Inti (Active Product Schema)

Seluruh skema berada di `src/db/schema/`:
- **Auth (`auth.ts`):** `user`, `session`, `account`, `verification`
- **Profil, Pengaturan & Privasi (`profile.ts`):** `user_profiles`, `user_consents`, `user_settings`, `user_activity_days`
- **Target, Sesi, Percakapan, Evaluasi & Laporan (`interview.ts`):**
  - `interview_targets` (target posisi bebas, perusahaan opsional, JD opsional, bahasa, jenis wawancara)
  - `interview_sessions` (status `created | in_progress | paused | completed | cancelled | failed`)
  - `interview_turns` (mendukung pertanyaan adaptif/follow-up dari AI/ML maupun opsional `question_bank`)
  - `interview_turn_attempts` (riwayat attempt & versi transkrip)
  - `turn_evaluations` (penyimpanan hasil evaluasi & kutipan terverifikasi dari AI/ML)
  - `interview_reports` (laporan wawancara per sesi)
  - `question_bank` (opsional)
- **Learning Management (`learning.ts`, `resources.ts`):** `learning_units`, `learning_lessons`, `user_lesson_progress`, `learning_resources`, `user_learning_bookmarks`
- **Governance & Idempotency (`governance.ts`):** `model_manifests`, `rubric_versions`, `content_revisions`, `audit_logs`, `idempotency_records`

*(Tabel legacy `riasec_*`, `career_*`, `skills`, `user_skill_*`, `roadmap_*`, `preparation_*` masih dipertahankan di database agar migrasi non-destruktif aman, namun tidak lagi digunakan pada alur API aktif.)*
