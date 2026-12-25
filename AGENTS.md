# AGENTS.md — INKARIER Backend

Instruksi untuk AI coding agent yang bekerja di repository backend INKARIER.

## Baca sebelum mengubah kode
1. `docs/PRD.md` dan `docs/PRODUCT_SPEC.md` untuk keputusan produk.
2. `docs/ARCHITECTURE.md` untuk batas tanggung jawab lintas service.
3. `docs/API_CONTRACT.md` untuk kontrak FE↔BE↔AI.
4. `docs/AUTH_SECURITY.md` untuk auth, session, authorization, dan keamanan.
5. `docs/IMPLEMENTATION_SPEC.md`, `docs/IMPLEMENTATION_ROADMAP.md`, `docs/BACKEND_WORK_GUIDE.md`, dan `docs/BE_REPO_AUDIT.md` untuk pekerjaan BE.

## Aturan wajib
- BE adalah sumber kebenaran untuk identity/session, authorization, ownership, database, official evaluation/report, learning path snapshot, attempts, dan progress.
- Ambil user identity dari session server. Jangan percaya `user_id` dari request body/browser.
- Bedakan session tidak ada/tidak valid (401) dari kegagalan dependency auth/database (5xx).
- Terapkan onboarding gate, role check, dan resource ownership pada setiap route/service yang relevan.
- FE tidak boleh memanggil AI langsung. Panggil AI melalui private client BE dengan validasi request/response yang ketat.
- Secret AI hanya di server; production harus fail closed jika konfigurasi wajib tidak ada.
- Simpan provenance/version untuk output yang memengaruhi score atau konten personal.
- Realtime assessment bersifat provisional; satu final evaluation/report menjadi score-of-record.
- Answer key tetap di server. Client hanya mengirim jawaban user.
- Audit schema dan migration sebelum menambah tabel/kolom. Jangan menghapus legacy data/route tanpa usage audit, backup, migration, dan rollback plan.

## Cara bekerja
1. Audit route, middleware, service, schema, migration, dan caller sebelum coding.
2. Pertahankan route existing sampai pengganti dan consumer-nya terbukti bekerja.
3. Integrasikan endpoint AI yang sudah tersedia; jangan memindahkan logika AI ke BE atau menulis ulang AI service.
4. Kerjakan per task/PR kecil. Tambahkan test untuk auth, ownership, validation, idempotency, dan error path.
5. Jalankan test dan migration checks dari repo ini; untuk perubahan kontrak, jalankan contract tests dengan AI.
6. Laporkan perubahan, hasil test, risiko migrasi, serta hal yang belum terverifikasi.
