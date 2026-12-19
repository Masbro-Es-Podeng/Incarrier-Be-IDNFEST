# INKARIER — Open Decisions (Keputusan yang Menunggu Persetujuan Tim)

Backend sudah menyiapkan fondasi tabel, versi, dan kontrol izin untuk semua poin di bawah ini, **tanpa mengarang keputusan bisnis/psikometrik/legal yang belum disetujui tim**.

| ID | Topik | Status Saat Ini di Backend | Tindakan yang Diperlukan Tim |
| :--- | :--- | :--- | :--- |
| **OD-01** | Penyimpanan data & shared cache | Data pribadi disimpan di PostgreSQL per akun (`user_id`). | Frontend/PWA wajib memastikan data pribadi tidak masuk shared service worker cache. |
| **OD-02** | Kamera | Consent `camera` tersedia terpisah; tidak ada upload/recording/face analysis di BE. | Pastikan FE menjaga kamera off secara default (preview lokal opsional saja). |
| **OD-03 & OD-08** | 18 Butir RIASEC & Answer Key | Tabel `riasec_instruments` & `riasec_items` siap. Non-prod memakai `riasec-fixture-v1` (`test_fixture`). Produksi menolak jika belum ada instrumen `approved`. | Tim harus menyusun & menyetujui 18 butir final, kunci scoring, dan lisensi/disclaimer. |
| **OD-04** | Bahasa Inggris | Default locale `id-ID`; schema mendukung multi-locale per konten. | Jika ingin mengaktifkan `en-US`, sediakan bank soal, rubrik, dan uji evaluasi English terpisah. |
| **OD-05** | Model AI/ML & Manifest | Tabel `model_manifests` siap (`sha256`, `actual_size_bytes`, `license`, `runtime`). | Tim AI/ML mengisi manifest final dan hasil benchmark (F1, latensi, agreement). |
| **OD-06** | Usia Minimum & Consent Wali | Belum memaksa batas usia atau alur wali secara sepihak. | Review legal/produk sebelum pilot publik untuk menentukan usia minimum & mekanisme wali. |
| **OD-07** | Metodologi & Sumber Gaji | Tidak menampilkan angka gaji karangan. `career_catalog.salary_note` menjelaskan bahwa data gaji belum ditampilkan. | Jika ingin menampilkan gaji, sepakati sumber resmi (mis. BPS/Sakernas) dan buat tabel `wage_observations`. |
| **OD-09** | Bank Soal Final & Deskriptor Rubrik STAR 0–4 | Master seed `star-v1-id` memiliki `scoring_enabled = false`. Dev/test memakai `star-fixture-v1-id`. | Review manusia & persetujuan deskriptor level 0–4 + bank soal terkurasi final sebelum aktif di produksi. |
| **OD-10** | Email Verification & Reset Password | Better Auth sudah mengaktifkan email verification & reset password hook (`dev_outbox` di lokal). | Konfigurasi SMTP/email provider produksi sebelum rilis. |
| **OD-11** | Retensi Backup & Penghapusan | `DELETE /api/v1/account` menghapus data di DB utama secara langsung. | Tetapkan masa retensi backup database & jadwal purge sebelum pilot publik. |
| **OD-12** | Jalur Audio STT Final | Backend hanya menerima transkrip teks hasil review (`transcript_text`, `transcript_source`). Raw audio tidak disimpan. | Tim FE + AI/ML memilih jalur STT (browser/lokal/server) setelah uji WER & privasi. |
| **AI-CONTRACT** | Final API Contract FastAPI | Backend menggunakan kontrak Blueprint v3.1 `POST /internal/v1/evidence-extractions` (lihat `AI_ML_INTEGRATION.md`). | Konfirmasi bersama anggota tim AI/ML agar endpoint, field, dan Bearer API key cocok 100%. |
