# INKARIER — Product Flow & Backend System Design Spec

**Tanggal:** 17 Desember 2026  
**Tim:** 3 Orang (1 Backend, 1 AI/ML, 1 Frontend)  
**Baseline Referensi:** PRD v3.0, [architecture.md](../../architecture.md), [decisions.md](../../decisions.md), [ai-service-contract.md](../../ai-service-contract.md)

---

## 1. Intent & Why

INKARIER adalah platform persiapan karier dan latihan wawancara kerja berbasis AI untuk *fresh graduate*, *job seeker*, dan pemula tanpa pengalaman kerja formal. Masalah utama mereka adalah bingung menentukan arah posisi yang sesuai minat serta kesulitan menyusun jawaban wawancara yang terstruktur dan meyakinkan.

Desain ini menyatukan visi **PRD v3.0** dengan pendekatan pragmatis agar tim 3 orang dapat menyelesaikan alur *end-to-end* yang nyata, tanpa fitur setengah matang dan tanpa data *dummy/seeder* karangan sendiri.

---

## 2. Goals, Non-Goals, dan Anti-Goals

### Goals
- **Kendali penuh di tangan user:** Wawancara, daftar skill, dan materi latihan **wajib mengikuti Target Karier yang dipilih user**.
- **Onboarding mulus gaya Duolingo/Airlearn:** Pengguna baru langsung dipandu langkah demi langkah (pilih target karier → tawaran tes minat RIASEC opsional → layar *Personalization & Preparation*), sedangkan pengguna lama langsung masuk ke Dashboard (`/beranda`).
- **RIASEC sebagai nilai tambah (*point plus*):** Opsional tetapi disarankan bagi yang ingin eksplorasi atau melihat rekomendasi karier alternatif, sekaligus menjadi konteks personalisasi tambahan untuk AI/ML.
- **Data karier nyata (tanpa dummy seeder):** Profesi, tugas, dan skill diambil dari taksonomi resmi **O*NET / ESCO** dengan *read-through cache* di database.
- **Evaluasi STAR berbasis bukti:** Penilaian 6 dimensi STAR disertai kutipan kalimat asli dari transkrip yang sudah direview user.

### Non-Goals (Ditunda dari Fase Awal)
- Tidak membangun Admin Content Studio (`/admin/*` publik), kamera/face analysis, *leaderboard* publik, atau kuis/game di luar alur PRD.
- Tidak menjalankan model LLM/STT/TTS besar secara lokal di browser pada fase pertama (eksekusi AI dipusatkan di AI/ML Service terpisah agar stabil di semua perangkat).
- Tidak membangun sinkronisasi *offline-first* penuh di fase pertama.

### Anti-Goals
- Sistem **tidak boleh** memaksa atau mengunci user ke karier tertentu berdasarkan hasil RIASEC.
- Sistem **tidak boleh** menghasilkan skor palsu bila bukti di jawaban kurang (`INSUFFICIENT_EVIDENCE`), atau menyimpan audio mentah secara default.

---

## 3. Constraints

- **Kapasitas Tim:** 1 Backend (`incarrier-be`), 1 AI/ML (service terpisah), 1 Frontend.
- **Fondasi Repo Saat Ini:** Hono + TypeScript + Node.js (`>=22`), Zod, `jose` JWT/JWKS verifier (`src/middleware/auth.ts`), dan HTTP client AI (`src/clients/ai-service.client.ts`).
- **Kontrak AI P0:** Evaluasi menerima *user-reviewed transcript* pada `POST /internal/v1/evaluations` dengan `X-Request-Id` dan `Idempotency-Key`.

---

## 4. Approaches Considered & Selected

### A. Alur Produk (Onboarding & Personalisasi)
- **Alternatif 1 — RIASEC Wajib Mutlak:** Semua user baru dipaksa mengisi 18 item RIASEC sebelum bisa melihat aplikasi. *Ditolak* karena berisiko tinggi membuat user yang sudah punya tujuan karier merasa terhambat.
- **Alternatif 2 (Dipilih) — Target Karier Wajib + RIASEC Opsional (Disarankan):** User memilih target kariernya di onboarding, lalu diberi 2 pilihan ala Duolingo/Airlearn: **[Disarankan] Tes Minat RIASEC** atau **[Lewati] Langsung ke Persiapan**. Interview tetap 100% mengikuti target karier pilihan user.

### B. Arsitektur Backend (`incarrier-be`)
- **Alternatif 1 — Managed-Auth Monolith (Supabase/Clerk + Postgres):** Cepat di awal, tetapi terikat layanan auth eksternal.
- **Alternatif 2 (Dipilih) — Self-Contained Modular Monolith (Hono + PostgreSQL + Drizzle ORM + Native JWT Auth):**
  - Menggunakan **PostgreSQL + Drizzle ORM** (sesuai referensi PRD v3.0) dan **Auth mandiri** (`crypto.scrypt` + `jose` JWT).
  - **Career Taxonomy Engine:** Klien ke API/dataset resmi **O*NET / ESCO** dengan *read-through cache* di PostgreSQL.
  - **AI Orchestrator:** Memanggil AI Service (FastAPI) secara sinkron dengan `Idempotency-Key` dan validasi Zod, serta menyimpan transkrip di DB sebelum evaluasi agar aman di-*retry*.
- **Alternatif 3 — Async Queue (Redis + BullMQ):** *Over-engineered* untuk beban MVP dan menambah kerumitan *polling/WebSocket* di FE.

---

## 5. Sitemap Resmi (Sesuai PRD v3.0 Bagian 5)

Navigasi utama dibatasi maksimum **5 menu**: **Beranda, Eksplorasi, Latihan, Progres, Pengaturan**.

| Route | Fungsi | Akses |
| :--- | :--- | :--- |
| `/` | Landing page, value produk, batas AI, CTA Daftar/Masuk | Publik |
| `/register`, `/login` | Daftar akun & masuk | Publik |
| `/onboarding` | Onboarding interaktif gaya Duolingo (termasuk pilih Target Karier) | User baru |
| `/asesmen` | Asesmen minat RIASEC eksploratif (opsional/disarankan, *auto-save*) | Akun |
| `/persiapan` | *Personalization & Preparation* nyata (simpan konteks, tarik skill, *warm-up* AI) | Akun |
| `/beranda` | Dashboard personal (greeting, journey, *continue practicing*, rekomendasi, progres) | Akun |
| `/hasil` | Profil 6 skor RIASEC (jika sudah diisi) & rekomendasi posisi | Akun |
| `/karier`, `/karier/:slug` | Career Explorer dari data resmi O*NET/ESCO & ganti target karier | Akun |
| `/roadmap` | Skill gap & checklist skill inti dari target karier | Akun |
| `/belajar` | Learning Hub materi terkurasi per skill & panduan STAR | Akun |
| `/latihan` | Setup interview (posisi, 3/5 soal, mode suara/teks) & cek perangkat | Akun |
| `/latihan/sesi/:id` | Rina Interview Room & *Transcript Review* | Pemilik sesi |
| `/laporan/:id` | Rapor 6 dimensi STAR, kutipan bukti, saran aksi, & *Latih Ulang* | Pemilik sesi |
| `/progres` | Riwayat sesi, tren skor, dan *streak* privat | Akun |
| `/pengaturan`, `/privasi` | Preferensi suara/teks, *retake* RIASEC, ekspor data, hapus akun/sesi, logout | Akun |

---

## 6. Alur Pengalaman Pengguna (*Detailed Storytelling Flow*)

### Fase 1: Pengguna Baru — Dari Daftar hingga Ruang Belajar Terbuka
1. **Landing & Daftar (`/`, `/register`):** Azka (fresh graduate) membaca ringkasan cara kerja INKARIER dan batasan AI (simulasi latihan, bukan psikotes/HRD resmi), lalu mendaftar dengan nama, email, password, dan persetujuan data. Setelah daftar, ia **tidak langsung masuk Dashboard**.
2. **Onboarding Gaya Duolingo (`/onboarding`):** Layar bersih menampilkan 1 pertanyaan per langkah:
   - Status (*Fresh Graduate / Job Seeker / Pemula tanpa pengalaman kerja formal*) & tujuan latihan.
   - Pemilihan **Target Karier** (misalnya Azka memilih *Frontend Developer*, atau klik *"Belum tahu, bantu rekomendasikan"*).
   - Layar pilihan ala Duolingo/Airlearn:
     - **[Disarankan] Ikuti Tes Minat Singkat (`/asesmen`)** untuk mendapat wawasan & rekomendasi posisi alternatif.
     - **[Lewati] Langsung Siapkan Ruang Latihanku (`/persiapan`)** bila sudah yakin ingin langsung latihan sesuai target pilihannya.
3. **Asesmen RIASEC Opsional (`/asesmen`):** Jika memilih tes, Azka mengisi 18 item pernyataan minat (*auto-save* tiap klik). Setelah selesai, ia melihat wawasan baru—misalnya selain *Frontend Developer*, minatnya juga cocok di *UI/UX Designer*. Azka tetap bebas memilih posisi mana yang mau dikunci sebagai target utamanya sekarang.
4. **Personalization & Preparation (`/persiapan`):** Layar penuh tampil dengan progres nyata (*"Menyiapkan ruang latihan Frontend Developer..."*): Backend menyimpan profil & konteks, mengambil daftar skill/tugas asli profesi tersebut dari O*NET/ESCO, dan melakukan *warm-up* layanan AI. Jika gagal, tersedia tombol **Coba Lagi**.

### Fase 2: Ruang Belajar Terbuka (`/beranda` & 5 Menu Utama)
5. **Beranda (`/beranda`):** Azka disambut namanya beserta target karier aktifnya, peta *Your Interview Journey*, tombol utama **Continue Practicing**, rekomendasi posisi, dan ringkasan progres nyata (dimulai dari 0 tanpa data palsu).
6. **Eksplorasi (`/hasil`, `/karier`, `/karier/:slug`, `/roadmap`, `/belajar`):** Azka dapat mengecek profil RIASEC-nya (atau mengambilnya nanti jika tadi dilewati), menjelajahi profesi lain dan mengganti target karier di `/karier`, menandai skill yang sudah ia kuasai dari proyek kuliah di `/roadmap`, serta membaca materi pengantar STAR/skill di `/belajar`.
7. **Latihan & Rina Interview Room (`/latihan` → `/latihan/sesi/:id`):**
   - Azka memilih sesi cepat **3 pertanyaan** atau **5 pertanyaan**, mode **Suara + Teks** (dengan *fallback* ke **Mode Teks** kapan saja bila mic bermasalah).
   - Rina membacakan pertanyaan yang 100% relevan dengan *Frontend Developer* (disesuaikan untuk konteks proyek kuliah/magang/organisasi).
   - Azka merekam atau mengetik jawabannya, lalu masuk ke **Transcript Review** untuk mengecek/mengedit teks sebelum dikirim agar tidak dirugikan oleh salah tangkap suara.
8. **Rapor STAR & Latih Ulang (`/laporan/:id`):** Azka melihat skor 6 dimensi STAR (*Situation 15%, Task 15%, Action 25%, Result 20%, Relevance 15%, Communication Clarity 10%*), **kutipan kalimat aslinya** sebagai bukti, atau status *Belum Cukup Bukti* bila jawaban terlalu singkat. Di bawah saran perbaikan, Azka dapat langsung menekan **"Latih Ulang Pertanyaan Lemah"**.
9. **Progres & Pengaturan (`/progres`, `/pengaturan`, `/privasi`):** Azka memantau tren skor antar-sesi, mengatur preferensi suara/teks, mengambil ulang RIASEC, mengekspor laporan, menghapus sesi/akun, atau logout.

### Fase 3: Pengguna Lama (`/login`)
10. Saat kembali di hari berikutnya dan masuk melalui `/login`, sistem mendeteksi bahwa onboarding-nya sudah selesai, sehingga Azka **langsung masuk ke `/beranda`** dan dapat melanjutkan latihan tanpa mengulang langkah awal.

---

## 7. Arsitektur Modul Backend (`incarrier-be/src/`)

- `src/db/` — Koneksi PostgreSQL, skema Drizzle (`users`, `user_profiles`, `riasec_attempts` [nullable per user], `occupations_cache`, `interview_sessions`, `interview_turns`), dan migrasi.
- `src/modules/auth/` — `register`, `login`, `me` (mengembalikan status `{ onboarding_done, riasec_done, preparation_done }`).
- `src/modules/onboarding/` — Simpan profil, `target_career`, dan consent.
- `src/modules/riasec/` — Instrumen, *auto-save* draft, dan scoring deterministik.
- `src/modules/careers/` — Konektor resmi O*NET/ESCO + *read-through cache* PostgreSQL + `roadmap` skill.
- `src/modules/interview/` — Orchestrator sesi/turn, generate pertanyaan berbasis skill O*NET/ESCO, submit *reviewed transcript* ke AI (`POST /internal/v1/evaluations` dengan `Idempotency-Key`), dan rapor.
- `src/modules/progress/` & `src/modules/privacy/` — Riwayat sesi, agregasi dashboard, ekspor JSON, dan hapus akun/sesi.

---

## 8. Hal yang Ditinggalkan ke Tahap Rencana Implementasi (`writing-plans`)

1. Penetapan skema tabel Drizzle secara rinci dan file migrasi awal.
2. Penambahan kontrak `POST /internal/v1/questions/generate` di [ai-service-contract.md](../../ai-service-contract.md) bersama tim AI/ML.
3. Pemilihan konektor pertama (O*NET vs ESCO) berdasarkan ketersediaan kredensial API tim.
