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

Buka PowerShell atau pgAdmin, lalu buat database bernama `inkarier`:

```powershell
psql -U postgres -c "CREATE DATABASE inkarier;"
```

*(Jika sudah ada, lewati langkah ini.)*

## 3. Atur `DATABASE_URL` di `.env`

Salin `.env.example` menjadi `.env` jika belum ada:

```powershell
Copy-Item .env.example .env
```

Isi `DATABASE_URL` sesuai username/password PostgreSQL kamu:

```env
DATABASE_URL=postgresql://postgres:password_kamu@localhost:5432/inkarier
```

## 4. Jalankan Migration & Seed

1. Jalankan migration untuk membuat seluruh tabel:
   ```powershell
   npm run db:migrate
   ```
2. Untuk pengembangan & pengujian lokal (mengisi fixture RIASEC 18 item, katalog karier starter, learning resources, question bank, dan rubric fixture):
   ```powershell
   npm run db:seed:fixture
   ```
3. Untuk produksi (hanya master governance tanpa fixture dev):
   ```powershell
   npm run db:seed
   ```
4. (Opsional) Promosikan akun yang sudah terdaftar menjadi admin untuk menguji endpoint `/api/v1/admin/*`:
   ```powershell
   npm run admin:promote -- emailkamu@example.com admin
   ```

## 5. Daftar Tabel Utama

Seluruh skema berada di `src/db/schema/`:
- **Auth (Better Auth):** `user`, `session`, `account`, `verification`
- **Profil & Privasi:** `user_profiles`, `user_consents`, `user_settings`, `user_activity_days`
- **RIASEC:** `riasec_instruments`, `riasec_items`, `riasec_attempts`
- **Personalization:** `personalization_snapshots`, `preparation_runs`, `preparation_steps`
- **Karier & Skill:** `skills`, `career_catalog`, `career_skills`, `user_career_preferences`, `user_target_careers`, `career_recommendation_runs`, `career_recommendations`, `user_skill_progress`, `user_skill_evidence`, `roadmap_plans`, `roadmap_items`
- **Learning Hub:** `learning_resources`, `user_learning_bookmarks`
- **Interview & Evaluasi:** `question_bank`, `interview_sessions`, `interview_turns`, `interview_turn_attempts`, `turn_evaluations`
- **Governance & Idempotency:** `model_manifests`, `rubric_versions`, `content_revisions`, `audit_logs`, `idempotency_records`
