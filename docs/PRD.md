# Product Requirements Document (PRD) — InCarrier

**Versi:** 1.1  
**Status:** Baseline produk disepakati; acceptance criteria dan kesiapan konten/AI perlu validasi sebelum production release.  
**Tanggal baseline:** 25 Desember 2026  
**Dokumen detail:** `PRODUCT_SPEC.md`  
**Produk:** Platform persiapan wawancara kerja berbasis AI.

---

## 0. Keputusan produk yang menjadi baseline

Keputusan berikut disepakati oleh product owner dan menjadi batas untuk seluruh desain FE, BE, AI, database, konten, dan admin.

| Dimensi | Keputusan baseline | Implikasi |
|---|---|---|
| Scope | **Interview preparation only** | Produk fokus pada simulasi interview, evaluasi jawaban, pembelajaran personal, dan pengukuran perkembangan. Bukan job board, psikotes, atau platform tes masuk kerja umum. |
| Learning Path | **Personal learning path** | Path dibuat berdasarkan bukti dari interview pengguna, bukan kurikulum yang sama untuk semua orang. Pustaka materi kurasi tetap boleh tersedia sebagai referensi umum. |
| Target pengguna | **Fresh graduate dan experienced job seeker** | Satu produk melayani dua kelompok melalui experience level, konteks target, dan jenis bukti pengalaman yang berbeda. |
| Bahasa | **Bahasa Indonesia dan English** | Bahasa antarmuka dan bahasa interview diatur terpisah. Rilis awal menetapkan locale `id-ID` dan `en-US`; dukungan bahasa lain tidak boleh diklaim. |

Keputusan di atas mengunci **arah produk**, bukan menyatakan seluruh kapabilitas sudah tersedia di source code.

## 1. Product vision

**InCarrier membantu pencari kerja mempersiapkan wawancara kerja dengan cara berlatih pada konteks posisi yang dituju, menerima evaluasi jawaban yang dapat dijelaskan melalui bukti, memperbaiki kelemahan tertentu, dan mengukur perubahan pada simulasi berikutnya.**

InCarrier berfokus pada kualitas persiapan interview. Produk tidak menjanjikan kelulusan seleksi atau penerimaan kerja. Skor AI adalah hasil latihan berdasarkan pertanyaan, transkrip, dan rubric tertentu; skor bukan prediksi keputusan recruiter.

### 1.1 Product promise

Setelah menggunakan InCarrier, pengguna seharusnya dapat menjawab empat pertanyaan:

1. Apakah saya sudah berlatih untuk posisi yang tepat?
2. Bagian mana dari jawaban saya yang sudah kuat atau masih kurang?
3. Bukti apa yang mendasari penilaian tersebut?
4. Latihan spesifik apa yang sebaiknya saya lakukan berikutnya?

### 1.2 North Star Metric

**Jumlah pengguna yang menyelesaikan satu siklus latihan bermakna dalam 14 hari:**

1. menyelesaikan simulasi interview;
2. membuka laporan dengan evaluasi yang valid;
3. menyelesaikan setidaknya satu aktivitas perbaikan yang terkait dengan hasil evaluasi;
4. kembali melakukan simulasi untuk target yang sama atau target yang kompetensinya sebanding.

Siklus ini lebih bermakna daripada jumlah akun, klik, prompt AI, lesson yang dibuka, atau total soal yang dihasilkan.

### 1.3 Prinsip produk yang tidak boleh dilanggar

1. **Evidence first:** penilaian dan diagnosis harus merujuk pada jawaban aktual pengguna.
2. **No fake personalization:** tidak ada skor, kelemahan, rekomendasi personal, riwayat, streak, atau progress tanpa data yang mendukungnya.
3. **One official score:** satu evaluator resmi menjadi sumber skor interview. Review, Summary, Instructor, dan Realtime tidak membuat skor final kedua.
4. **Explain why:** rekomendasi belajar menyebut alasan, fokus kompetensi, dan sumber evaluasinya.
5. **Target has consequences:** target memengaruhi konteks pertanyaan, level, kompetensi, learning path, dan filter progress.
6. **Language parity:** Indonesia dan English harus memiliki makna pertanyaan, instruksi, dan rubric yang setara; bukan sekadar diterjemahkan literal.
7. **Honest uncertainty:** bukti yang tidak cukup ditandai `insufficient_evidence`, bukan dipaksa menjadi skor rendah.
8. **Human-governed standards:** rubric dan materi umum harus memiliki owner, reviewer, versi, dan status publikasi.
9. **Privacy by design:** kumpulkan data seperlunya; user dapat mengelola data sesuai kebijakan privasi.
10. **Simple architecture:** satu FE, satu BE, satu AI service; jangan membuat service baru tanpa kebutuhan yang terbukti.

## 2. Problem statement

Pencari kerja sering berlatih interview melalui daftar pertanyaan, video tips, atau chatbot generik. Mereka sulit mengetahui apakah jawaban benar-benar relevan dengan posisi yang dituju, bukti apa yang kurang, dan cara memperbaikinya secara terstruktur.

InCarrier perlu menghubungkan aktivitas yang selama ini terpisah:

**Target pekerjaan → Simulasi interview → Laporan berbukti → Learning Path personal → Latihan perbaikan → Simulasi ulang.**

Masalah sistem saat ini bukan hanya kekurangan halaman. Learning aktif, generator AI, rubric, laporan, tracking, dan navigasi belum seluruhnya menjadi satu siklus produk. Beberapa endpoint AI sudah tersedia, tetapi adapter BE dan alur pengguna belum lengkap.

## 3. Target pengguna

### 3.1 Segmen A — Fresh graduate / first-job seeker

Konteks umum:
- Belum memiliki pengalaman kerja formal atau pengalaman formal masih terbatas.
- Memiliki bukti pengalaman dari kuliah, organisasi, magang, kepanitiaan, proyek, kompetisi, kegiatan sukarela, atau proyek pribadi.
- Membutuhkan bantuan menyampaikan kontribusi individu, proses, keputusan, dan hasil.

Perilaku produk:
- Pertanyaan boleh meminta contoh dari kuliah, organisasi, magang, proyek, atau kegiatan lain.
- Jangan mengasumsikan pengguna tidak punya bukti hanya karena belum pernah bekerja penuh waktu.
- Feedback membantu memisahkan kontribusi individu dari hasil tim.
- Pengguna tidak dipaksa mengarang pengalaman kerja.

### 3.2 Segmen B — Experienced job seeker

Konteks umum:
- Memiliki pengalaman profesional, freelance, kontrak, bisnis, proyek, atau pengalaman relevan lainnya.
- Perlu menjelaskan kompleksitas pekerjaan, dampak, trade-off, keputusan, konflik, kepemimpinan, dan hasil.
- Membutuhkan pertanyaan yang sesuai dengan level posisi yang dituju.

Perilaku produk:
- Pertanyaan dan follow-up dapat meminta konteks, tanggung jawab, keputusan, skala, kolaborasi, dan hasil.
- Feedback menilai kejelasan kontribusi dan bukti dampak tanpa mengarang angka.
- Tidak menganggap senioritas hanya berdasarkan lama bekerja; level target dan konteks posisi tetap menjadi input.

### 3.3 Satu sistem, bukan dua produk

Segmen pengguna tidak membuat dua aplikasi, dua dashboard, atau dua Learning Path engine. Perbedaan pengalaman ditentukan oleh:

- `candidate_stage` sebagai konteks profil (misalnya `early_career` atau `experienced`);
- `experience_level` pada target/sesi (`entry`, `junior`, `intermediate`, `senior`);
- riwayat/pengalaman yang dipilih pengguna untuk konteks jawaban;
- job description dan kompetensi posisi jika tersedia.

`candidate_stage` tidak boleh dipakai sebagai satu-satunya penentu level pertanyaan. `experience_level` target adalah konteks yang lebih dekat dengan posisi yang sedang dilatih.

### 3.4 Jobs to be done

- “Bantu saya berlatih untuk posisi yang sedang saya incar.”
- “Berikan pertanyaan yang relevan dengan level dan bahasa interview saya.”
- “Tunjukkan bagian jawaban saya yang kuat dan yang belum terbukti.”
- “Bantu saya memperbaiki jawaban berdasarkan kelemahan yang ditemukan.”
- “Tunjukkan apakah kualitas jawaban saya berubah setelah latihan.”

## 4. Batas ruang lingkup

### 4.1 In scope — core product

1. Sign-in melalui Google OAuth sesuai keputusan autentikasi proyek.
2. Onboarding ringan dan pengaturan bahasa.
3. Profil kandidat dengan konteks early-career atau experienced.
4. Pengelolaan satu atau lebih target interview.
5. Simulasi interview sesuai role, experience level, tipe pertanyaan, dan bahasa.
6. Pertanyaan lanjutan yang merespons jawaban dan bukti yang belum lengkap.
7. Evaluasi jawaban berbasis evidence dan rubric yang disetujui.
8. Laporan sesi: summary, review, strengths, gaps, evidence, dan instructor feedback.
9. Personal Learning Path dari evaluasi yang memenuhi syarat.
10. Aktivitas latihan Learning Path: multiple choice, error spotting, dan jawaban skenario terbuka sesuai generator yang tersedia.
11. Grading dan feedback untuk jawaban tes aktual.
12. Progress berdasarkan riwayat interview dan hasil belajar aktual.
13. Profil, pengaturan, privasi, bantuan, dan logout.
14. Admin governance minimum untuk materi, question bank, rubric, versi AI, dan audit.

### 4.2 Out of scope — bukan tujuan core product saat ini

- Job board, apply pekerjaan, atau agregator lowongan.
- Career matching atau rekomendasi jurusan/karier yang luas.
- Tes psikometri, kepribadian, IQ, minat-bakat, atau diagnosis psikologis.
- Tes seleksi kerja umum yang tidak berhubungan dengan kompetensi interview.
- LMS generik dengan course builder bebas, kelas, sertifikat, dan katalog kursus besar.
- Work-sample assessment seperti coding sandbox, spreadsheet simulator, atau case assessment interaktif sebagai fitur core rilis awal.
- Social feed, leaderboard, streak gamification kompleks, dan komunitas.
- Multi-tenant enterprise administration.
- Microservices baru, event bus, atau workflow engine generik.

**Batas penting:** technical interview yang benar-benar menilai kode, SQL, desain sistem, atau keahlian teknis memerlukan pertanyaan, evaluator, dan rubric domain-spesifik. Rilis awal boleh menanyakan pengalaman proyek/penyelesaian masalah teknis dalam bentuk interview, tetapi tidak boleh mengklaim melakukan penilaian teknis mendalam sebelum evaluator tersebut tersedia dan tervalidasi.

## 5. Struktur navigasi dan sitemap

### 5.1 Navigasi utama pengguna

1. **Beranda** — ringkasan status dan tindakan berikutnya.
2. **Target** — posisi yang sedang dipersiapkan.
3. **Latihan** — simulasi interview dan riwayat sesi.
4. **Learning Path** — rekomendasi dan latihan personal.
5. **Laporan** — hasil setiap simulasi.
6. **Progres** — perubahan antar-sesi dan aktivitas belajar.

Menu akun:
- Profil
- Pengaturan
- Privasi
- Pusat Bantuan
- Logout

Admin berada di area terpisah dan tidak ditampilkan kepada user biasa.

### 5.2 Sitemap

```text
PUBLIC
├── /                         Landing
├── /fitur                    Penjelasan manfaat dan cara kerja
├── /panduan                  Panduan menjawab interview
├── /tentang                  Tentang InCarrier
└── /bantuan                  FAQ publik

AUTH
├── /login                    Google OAuth entry
└── /register                 Alias menuju /login

ONBOARDING
└── /onboarding               Profil dan preferensi awal

APP (authenticated + onboarding complete)
├── /beranda                  Ringkasan dan next best action
├── /target                   Daftar dan kelola target
├── /target/:targetId         Detail target
├── /latihan                  Mulai simulasi dan riwayat sesi
├── /latihan/sesi/:sessionId  Ruang simulasi
├── /learning-path            Path personal dan pustaka referensi
├── /learning-path/:pathId    Detail path
├── /learning-path/:pathId/modul/:moduleId  Materi dan tes modul
├── /laporan                  Daftar laporan
├── /laporan/:reportId        Detail laporan
├── /progres                  Perkembangan terukur
├── /akun/profil              Profil kandidat
├── /pengaturan               Bahasa dan preferensi
├── /privasi                  Consent, ekspor, penghapusan data
└── /bantuan                  FAQ dan bantuan penggunaan

ADMIN (role terpisah)
└── /admin
    ├── /content              Materi kurasi dan metadata
    ├── /questions            Question bank dan status review
    ├── /rubrics              Rubric dan versi
    ├── /ai-versions          Prompt/model manifest
    ├── /audit                Audit log
    └── /health               Status integrasi dan error agregat
```

### 5.3 Aturan navigasi

- Beranda selalu mengarahkan pengguna ke tindakan yang relevan berdasarkan state server.
- Target adalah konteks wajib untuk sesi interview pada baseline produk.
- Laporan tidak dapat dibuat manual oleh user; laporan muncul dari sesi yang selesai dievaluasi.
- Personal Learning Path tidak muncul sebagai path siap pakai bila belum ada bukti evaluasi yang memenuhi syarat.
- Pustaka materi umum dapat diakses sebagai referensi tanpa mengklaim personalisasi.
- Progres tidak menampilkan chart jika data tidak cukup.
- Semua halaman dan API private tetap dilindungi backend; route guard FE hanya untuk UX.

## 6. Core product loop

```text
Buat/pilih Target
      ↓
Pilih bahasa dan fokus interview
      ↓
Selesaikan Simulasi Interview
      ↓
Jawaban disimpan dan dievaluasi
      ↓
Laporan dengan evidence
      ↓
Learning Path personal (jika eligible)
      ↓
Kerjakan latihan dan tes modul
      ↓
Lakukan simulasi ulang untuk target yang sama/sebanding
      ↓
Bandingkan hasil jika rubric dan konteks kompatibel
```

## 7. Requirement per fitur

### F-01 — Beranda

**Tujuan:** membantu user mengetahui apa tindakan paling relevan berikutnya.

Prioritas tindakan:
- Belum punya target → buat target.
- Sudah punya target tetapi belum pernah interview → mulai simulasi.
- Sesi masih diproses → buka status sesi.
- Report tersedia tetapi belum dibaca → lihat laporan.
- Ada Learning Path aktif → lanjutkan modul.
- Path selesai atau tidak ada modul tertunda → simulasi ulang.
- Data belum cukup untuk path → jelaskan syarat data dan arahkan ke interview.

Acceptance criteria:
- CTA utama berasal dari state aktual BE.
- Tidak ada score atau progress dummy.
- Satu CTA utama ditonjolkan; informasi sekunder tidak mengambil alih fokus.
- Jika AI/report sedang diproses, tampilkan state pending yang dapat dipulihkan.

### F-02 — Target interview

**Tujuan:** menyimpan konteks pekerjaan yang memengaruhi pertanyaan, evaluasi, learning path, dan progress.

Field minimum:
- `role_title` — wajib.
- `experience_level` — wajib untuk target; pilihan baseline `entry`, `junior`, `intermediate`, `senior`.
- `interview_focus` — pilihan kategori yang benar-benar didukung produk.
- `interview_locale` — `id-ID` atau `en-US`.

Field opsional:
- `company_name`.
- `job_description`.
- `industry` jika digunakan untuk konteks.
- `additional_context`.

Acceptance criteria:
- User dapat membuat, melihat, mengubah, mengaktifkan, dan mengarsipkan target miliknya.
- Hanya satu target aktif dipilih untuk konteks default pada satu waktu; user dapat berganti target.
- `user_id` selalu berasal dari session BE.
- Job description dibatasi panjang dan disimpan aman.
- Saat sesi dimulai, role, level, locale, focus, serta job context yang digunakan disimpan sebagai snapshot.
- Mengedit target tidak mengubah sesi, laporan, atau path lama.
- Target archived tidak dapat dipakai untuk memulai sesi baru kecuali diaktifkan kembali.

### F-03 — Simulasi interview

**Tujuan:** memberi latihan interview yang relevan dengan target dan menghasilkan jawaban aktual yang bisa dievaluasi.

Kategori pertanyaan baseline yang terlihat pada AI question-bank schema:
- Perkenalan.
- Motivasi.
- Pengalaman proyek.
- Pemecahan masalah.
- Kolaborasi.
- Komunikasi.
- Etika/keamanan.
- Situasional.

Kategori tersebut adalah kategori pertanyaan, bukan delapan mode aplikasi yang harus dipilih user. FE boleh menyajikannya dengan label sederhana seperti “General & behavioral” dan “Situational” bila pemetaan kontennya sudah jelas.

Aturan:
- Pertanyaan harus menggunakan target role, experience level, bahasa, dan job description bila tersedia.
- Fresh graduate boleh menggunakan contoh kuliah, organisasi, magang, proyek, atau kegiatan lain.
- Experienced job seeker boleh menggunakan pengalaman kerja, proyek profesional, keputusan, pencapaian, dan kepemimpinan.
- Follow-up digunakan untuk menggali evidence yang kurang, bukan mengulang pertanyaan secara acak.
- Text adalah mode dasar. Voice hanya ditawarkan jika jalur rekam/transkripsi/penyimpanan/evaluasi telah lulus end-to-end test.
- Realtime feedback diberi label sementara; tidak menggantikan evaluasi final.
- Jika AI gagal, sesi dan jawaban tersimpan serta dapat diproses ulang tanpa duplikasi.

Acceptance criteria:
- Semua jawaban disimpan dengan ID, urutan, timestamp, dan source modality.
- Setiap request write penting memiliki idempotency strategy.
- Tidak ada transcript yang hanya tinggal di state browser.
- Sesi yang dibatalkan tidak mendapat laporan seolah completed.
- Sesi dengan evaluasi pending/failure memiliki state yang dapat dijelaskan.

### F-04 — Evaluasi dan rubric

**Tujuan:** memberi penilaian yang konsisten, dapat dijelaskan, dan sesuai jenis pertanyaan.

Baseline rubric STAR di source AI saat audit memiliki enam dimensi dan bobot:

| Dimensi | Bobot baseline source |
|---|---:|
| Situation | 15% |
| Task | 15% |
| Action | 25% |
| Result | 20% |
| Relevance | 15% |
| Communication Clarity | 10% |
| **Total** | **100%** |

Rubric menggunakan level perilaku 0–4. Bobot dan level di atas adalah kondisi artefak `rubric_star_v1.json`, bukan klaim validitas psikometrik atau persetujuan HR. Status artefak ketika audit adalah `review` dan reviewer tercatat menunggu HR/Product Review. Rubric wajib disetujui sebelum menjadi score-of-record production.

Kriteria:
- Skor hanya diberikan jika policy evidence terpenuhi.
- Kutipan harus berasal dari transcript aktual dan diverifikasi terhadap sumber.
- Dimensi yang tidak memiliki evidence tidak boleh diperlakukan sebagai nilai 0 secara otomatis.
- Skor akhir harus menyimpan rubric version, model/prompt version, dan provenance.
- Communication clarity tidak boleh menilai aksen, gender, dialek, atau kecepatan bicara sebagai proksi kemampuan.
- Skor antar-rubric atau antar-versi tidak dibandingkan kecuali ada mapping kompatibilitas yang disetujui.
- Penilaian teknis domain-specific belum termasuk sampai rubric dan evaluator terkait tersedia.

Policy evidence dalam artefak saat ini memiliki parameter baseline `min_transcript_words=15`, `min_verified_star_dimensions=2`, dan `require_non_zero_relevance=true`. Parameter tersebut wajib diuji ulang melalui review manusia dan test dataset sebelum dikunci sebagai aturan produksi.

### F-05 — Laporan

**Tujuan:** menjelaskan hasil satu sesi interview dan memberikan tindakan lanjutan.

Bagian laporan:
1. Konteks sesi: target, level, bahasa, tipe fokus, waktu, durasi, status.
2. Status evaluasi: completed, insufficient evidence, atau pending/error.
3. Skor keseluruhan jika valid.
4. Breakdown dimensi sesuai rubric.
5. Evidence/quote yang mendukung penilaian.
6. Strengths yang teramati.
7. Gaps dan informasi yang belum disebut.
8. Review per pertanyaan/jawaban.
9. Summary sesi.
10. Instructor feedback dan contoh pendekatan perbaikan.
11. Rekomendasi latihan berikutnya.

Review, Summary, dan Instructor adalah artefak penjelasan dari transcript/evaluation yang sama. Ketiganya tidak menghasilkan skor resmi terpisah.

Acceptance criteria:
- Report hanya tersedia untuk owner sesi.
- Setiap feedback dapat ditelusuri ke jawaban/evaluation yang menjadi sumbernya.
- Tidak menciptakan detail pengalaman, angka, atau hasil yang tidak diucapkan user.
- Insufficient evidence dijelaskan sebagai keterbatasan data, bukan kegagalan pengguna.
- Laporan dapat dibuka ulang dengan versi rubric/model yang sama seperti saat dihasilkan.

### F-06 — Personal Learning Path

**Tujuan:** mengubah kelemahan yang ditemukan menjadi latihan spesifik.

Learning Path bukan course catalog, bukan psikotes, dan bukan kumpulan soal acak.

Eligibility baseline:
- Minimal satu sesi completed untuk user dan target yang sama.
- Minimal dua jawaban berbeda mempunyai final evaluation valid dan evidence memadai.
- Sumber evaluasi milik user yang sedang login.
- Evaluasi bukan pending, failed, cancelled, deleted, atau insufficient evidence.

Jika belum eligible:
- Jangan memanggil generator personal path.
- Tampilkan alasan, misalnya “Selesaikan interview dengan minimal dua jawaban yang dapat dievaluasi.”
- Pustaka materi umum tetap boleh ditampilkan dengan label “Materi umum”, bukan “direkomendasikan untuk Anda”.

Path berisi maksimal 1–3 fokus prioritas pada baseline awal. Tiap modul memiliki:
- fokus skill/dimensi;
- alasan rekomendasi;
- link ke report/answer sumber;
- objective yang dapat diamati;
- materi kurasi terkait jika tersedia;
- tips latihan;
- test items;
- estimated time yang realistis;
- hasil dan feedback setelah user mengerjakan.

Acceptance criteria:
- Setiap fokus memiliki evidence reference.
- Hanya dimensi yang memiliki data valid ikut diprioritaskan.
- Mistake disebut recurring jika muncul setidaknya dua kali pada attempt valid yang berbeda.
- Path disimpan sebagai immutable snapshot.
- Path baru supersede path lama, bukan menulis ulang sejarah.
- Sumber `llm_validated` dan `deterministic_fallback` dibedakan.
- Jika generator gagal, jangan membuat personal path generik yang diklaim sebagai hasil AI.

### F-07 — Latihan dan tes modul

Format baseline yang sudah muncul dalam schema generator AI:

| Format | Yang dilatih | Bentuk jawaban |
|---|---|---|
| `multiple_choice` | Memahami prinsip/struktur jawaban interview | Memilih opsi |
| `error_spotting` | Mengenali kelemahan atau kesalahan pada contoh jawaban | Memilih diagnosis/opsi |
| `star_scenario` | Menyusun respons terhadap skenario/pengalaman | Jawaban teks terbuka |

Ketiga format itu adalah assessment latihan interview, bukan psikotes. Tes pilihan ganda tidak boleh dianggap bukti tunggal kemampuan melakukan pekerjaan.

Acceptance criteria:
- Item dan answer key authoritative disimpan di BE.
- FE tidak menerima `correct_option_id`, `expected_elements`, HMAC token, atau scoring secret.
- Submission berisi jawaban aktual dan item ID saja.
- BE memuat snapshot item dari path milik user sebelum grading.
- Status `CORRECT`, `INCORRECT`, `SCORED`, `INSUFFICIENT_EVIDENCE`, dan `UNANSWERED` dipisahkan.
- Lulus modul tidak otomatis menaikkan skor interview.
- Hasil tes menjadi input untuk rekomendasi latihan, tetapi tetap terpisah dari interview score.

### F-08 — Progres

**Tujuan:** menunjukkan perubahan antar-waktu berdasarkan pengukuran yang dapat dibandingkan.

Metrik yang boleh ditampilkan:
- jumlah sesi interview completed;
- jumlah jawaban dengan evaluasi final valid;
- aktivitas/modul selesai;
- nilai tes modul berdasarkan attempt aktual;
- perubahan dimensi interview jika minimal dua pengukuran kompatibel tersedia;
- kelemahan yang berulang dan status tindak lanjutnya.

Acceptance criteria:
- Satu interview bukan tren.
- Score comparison memerlukan dimensi dan rubric yang sama/kompatibel.
- Interview score dan module test score ditampilkan terpisah.
- Tidak ada persentase improvement tanpa baseline dan denominator.
- Filter target harus jelas; data target berbeda tidak digabung otomatis.
- Saat data tidak cukup, tampilkan penjelasan dan syarat untuk memperoleh perbandingan.

### F-09 — Profil, pengaturan, privasi, dan bantuan

- Profil menyimpan informasi kandidat yang benar-benar dipakai untuk personalisasi.
- Pengaturan mengelola bahasa antarmuka dan preferensi yang benar-benar berpengaruh.
- Bahasa interview dipilih pada target atau sesi; tidak harus sama dengan UI language.
- Privasi menjelaskan pemrosesan transcript/audio, consent, retensi, ekspor, dan penghapusan sesuai dukungan BE.
- Pusat Bantuan berisi FAQ penggunaan; kanal kontak hanya ditampilkan jika benar-benar tersedia.
- Logout menginvalidasi session server, membersihkan client cache, lalu kembali ke halaman publik/login.

### F-10 — Admin governance

Admin bertanggung jawab atas kualitas dan status materi/standar, bukan membuat Learning Path satu per satu.

Scope minimum:
- content library metadata, tag, locale, version, status;
- question bank, role tags, level, question type, probes, source, reviewer;
- rubric, dimensions, weights, level descriptors, fairness notes, approval;
- AI model/prompt manifest version;
- audit log dan health/error agregat.

Admin tidak boleh membaca transcript privat secara default. Akses data pribadi memerlukan permission, tujuan sah, dan audit.

## 8. Bahasa dan terminologi

### 8.1 Locale rilis awal

- Bahasa Indonesia: `id-ID`.
- English: `en-US`.

Bahasa antarmuka (`ui_locale`) dan bahasa interview (`interview_locale`) adalah dua preferensi yang berbeda. Contoh valid: UI Indonesia, interview English.

### 8.2 Aturan kualitas bahasa

- Bahasa Indonesia menggunakan ejaan dan kosakata baku yang konsisten, dengan referensi KBBI dan pedoman ejaan Bahasa Indonesia.
- English menggunakan satu varian konsisten (`en-US`) untuk spelling, grammar, punctuation, dan terminology.
- Istilah teknis yang lazim dipakai industri boleh dipertahankan dalam English dengan penjelasan bila dibutuhkan.
- Gunakan glossary internal untuk istilah kompetensi dan produk.
- Jangan menerjemahkan kode dimensi, ID, atau status internal; tampilkan label lokal dari glossary.
- Makna pertanyaan, tingkat kesulitan, dan rubric harus sebanding antarbahasa.
- Evaluasi tidak boleh menurunkan skor hanya karena aksen atau dialek.

### 8.3 Batas dukungan saat ini

AI service menerima field bahasa generik, tetapi adapter yang diperiksa menormalkan locale dengan aturan: `en*` menjadi English dan locale lain menjadi Indonesian. Artefak question bank dan rubric saat audit berbahasa Indonesia. Karena itu:

- BE wajib meng-allowlist `id-ID` dan `en-US` pada rilis awal.
- `en-US` belum boleh dirilis sebagai bahasa penilaian setara sebelum question bank, rubric labels/descriptors, prompt, fallback, dan test dataset English direview.
- Jangan menganggap field `language` generik berarti seluruh bahasa didukung.

## 9. Sumber kompetensi dan relevansi pekerjaan

AI tidak boleh menjadi satu-satunya sumber pengetahuan tentang kebutuhan pekerjaan.

Urutan sumber konteks:
1. Job description yang diberikan pengguna dan disnapshot dengan izin.
2. Question bank/competency mapping yang telah direview.
3. Standar pekerjaan/keterampilan yang relevan dan memiliki sumber serta versi.
4. Konteks role dan experience level dari target.

Sumber referensi eksternal seperti O*NET, ESCO, atau standar kompetensi Indonesia hanya boleh dipakai sesuai cakupan geografis, lisensi, dan versi masing-masing. Jangan menyatakan satu taksonomi berlaku universal.

Jika job description tidak tersedia, sistem tetap boleh menjalankan latihan dengan pertanyaan umum yang sudah direview, tetapi jelaskan bahwa konteksnya lebih umum.

## 10. Product metrics

### Activation
- OAuth success rate.
- onboarding completion rate.
- persentase user baru membuat target.
- persentase pembuat target memulai interview pertama.

### Core value
- interview completion rate.
- persentase sesi selesai dengan evaluasi valid.
- report open rate.
- persentase user eligible yang membuat/ membuka personal path.
- module start dan completion rate.
- persentase user yang melakukan interview ulang pada target sama/sebanding dalam 7/14 hari.

### Quality and trust
- persentase nilai dengan evidence reference.
- tingkat `INSUFFICIENT_EVIDENCE` dan alasan.
- AI retry/failure rate.
- human-review disagreement rate jika sampel review sudah ada.
- parity quality Indonesia vs English.
- coverage role/experience level yang sudah direview.

### Guardrails
- auth error dipisah antara 401 dan 5xx.
- unauthorized resource access test harus nol.
- privacy export/delete completion status.
- AI cost dan latency per sesi completed.
- laporan yang terkirim tanpa provenance harus nol.

Jangan menetapkan klaim “meningkatkan peluang diterima kerja” atau target peningkatan skor tertentu sebelum ada riset dan bukti yang memadai.

## 11. Non-functional requirements

- Semua endpoint private memeriksa session server-side.
- Semua record di-query berdasarkan `user_id` dari session dan owner relationship.
- AI service hanya dipanggil melalui BE.
- Request/response AI divalidasi dengan schema BE yang sepadan dengan Pydantic.
- AI timeout dan retry terbatas; operasi retryable harus idempotent.
- Score/report/path menyimpan rubric, prompt, model, question-bank, content, dan locale version yang relevan.
- Log tidak menyimpan cookie, OAuth code, token, raw transcript, atau PII yang tidak diperlukan.
- API tidak mengekspos answer keys atau prompt internal.
- UI menangani loading, empty, ready, pending, partial, insufficient evidence, dan error.
- Aplikasi mendukung aksesibilitas dasar, keyboard navigation, dan layout mobile.

## 12. Release gates dan open decisions

### Gate A — sebelum beta bilingual untuk kedua segmen

- Question bank Indonesia dan English mempunyai role/experience coverage yang cukup, status approved/published, dan reviewer.
- Rubric telah direview HR/Product; English version memiliki parity semantik.
- Prompt/fallback dan AI evaluation telah diuji pada dataset yang mencakup fresh graduate serta experienced job seeker.
- BE sudah mengintegrasikan path generator dan grader; FE tidak memanggil AI langsung.
- Progress dan report menggunakan data riil.
- Target snapshot dan ownership tests lulus.

### Gate B — sebelum voice mode dipromosikan

- Rekaman, transkripsi, retry, penyimpanan, consent, dan evaluasi voice diuji end-to-end.
- Perbedaan transcript hasil ASR vs transcript yang diedit user dicatat.
- Tidak mengukur aksen sebagai kompetensi.

### Keputusan teknis/produk yang masih perlu ratifikasi

1. Strategi migrasi akun lama sebelum password login dimatikan.
2. Apakah voice menjadi mode beta atau hanya setelah validasi end-to-end.
3. Bentuk pertanyaan/format yang dipakai untuk interview technical; jangan aktifkan scoring teknis mendalam sebelum rubric khusus tersedia.
4. Approval owner dan reviewer untuk rubric bilingual.
5. Retensi audio/transcript dan detail consent sesuai kebijakan privasi.

## 13. Definition of Product Done

Core loop dianggap selesai hanya jika pengguna dapat:

1. login dan menyelesaikan onboarding;
2. memilih bahasa UI dan bahasa interview secara terpisah;
3. membuat target dengan role dan level yang jelas;
4. menyelesaikan simulasi interview yang relevan dengan target;
5. menerima laporan berbukti dengan status evaluasi yang jujur;
6. memperoleh Learning Path personal hanya jika data mencukupi;
7. menyelesaikan aktivitas tes yang benar-benar disimpan dan dinilai;
8. mengulang interview untuk target yang sama/sebanding;
9. melihat perbandingan yang valid atau penjelasan mengapa data belum cukup;
10. mengelola profil, preferensi, privasi, bantuan, dan logout;
11. tidak dapat mengakses data atau route milik pengguna lain.

Semua langkah diuji end-to-end menggunakan test accounts dan data test yang dibuat untuk pengujian. Fixture tidak boleh muncul sebagai aktivitas atau statistik pengguna production.
