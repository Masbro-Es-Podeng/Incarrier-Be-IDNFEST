# Product Specification — INKARIER

**Versi:** 1.0  
**Status:** Functional baseline untuk perincian desain, API, dan implementasi.  
**Parent PRD:** `PRD.md` v1.1  
**Tanggal:** 25 Desember 2026

Dokumen ini menerjemahkan keputusan PRD menjadi spesifikasi perilaku produk. Dokumen ini menjelaskan apa yang harus dilihat dan dilakukan pengguna, bagaimana fitur saling memengaruhi, data apa yang menjadi dasar, serta kondisi ketika fitur tidak boleh mengarang hasil.

---

## 1. Product contract

### 1.1 Satu kalimat produk

INKARIER adalah platform untuk berlatih interview berdasarkan target pekerjaan, memperoleh evaluasi jawaban berbukti, memperbaiki kelemahan melalui latihan personal, dan melihat perkembangan melalui simulasi ulang.

### 1.2 Core loop

```text
Target
  → Interview session
  → Actual answers/transcript
  → Official evaluation + evidence
  → Report
  → Personal Learning Path
  → Module practice/test
  → Re-interview
  → Comparable progress
```

Setiap fitur harus berkontribusi pada satu atau lebih langkah tersebut. Jika fitur tidak membantu siklus inti, fitur tidak termasuk prioritas MVP.

### 1.3 Konsep yang tidak boleh dicampur

| Konsep | Definisi | Bukan |
|---|---|---|
| Target | Konteks posisi yang sedang dilatih | Sekadar label dashboard |
| Interview session | Satu latihan interview dengan pertanyaan dan jawaban tersimpan | Chat biasa yang tidak punya lifecycle |
| Evaluation | Penilaian resmi terhadap jawaban berdasarkan rubric | Pendapat bebas AI |
| Report | Tampilan hasil satu session | Sumber skor kedua |
| Content Library | Materi umum yang dikurasi dan diberi versi | Progress personal |
| Personal Learning Path | Snapshot latihan dari bukti evaluasi milik user | Course yang sama untuk semua user |
| Module Attempt | Jawaban latihan yang benar-benar dikirim user | Progress berdasarkan modul dibuka |
| Progress | Ringkasan aktivitas dan hasil yang dapat dibandingkan | Grafik dekoratif |

## 2. Personas dan pengalaman berbeda

### 2.1 Early-career / fresh graduate

**Input konteks yang boleh digunakan:**
- proyek kuliah atau pribadi;
- organisasi dan kepanitiaan;
- magang/PKL;
- kompetisi;
- kegiatan sukarela;
- pekerjaan freelance/part-time bila ada.

**Aturan pertanyaan:**
- hindari prasyarat pengalaman kerja formal;
- gunakan “pekerjaan, proyek, organisasi, kuliah, atau kegiatan lain” bila relevan;
- minta pengguna menjelaskan tindakan pribadinya, bukan mengarang jabatan;
- jangan menyamakan “belum pernah bekerja” dengan “tidak punya pengalaman”.

**Contoh wording:**

> Ceritakan pengalaman ketika Anda harus menyelesaikan tugas bersama orang lain. Pengalaman tersebut boleh berasal dari kuliah, organisasi, magang, proyek, atau pekerjaan.

### 2.2 Experienced job seeker

**Input konteks yang boleh digunakan:**
- pekerjaan sekarang/sebelumnya;
- proyek profesional;
- target, tanggung jawab, dan ruang lingkup pekerjaan;
- keputusan dan trade-off;
- konflik, kolaborasi lintas fungsi, dan kepemimpinan;
- hasil yang benar-benar dapat dijelaskan.

**Aturan pertanyaan:**
- minta konteks kompleksitas, tanggung jawab personal, dan dampak;
- minta angka hanya jika pengguna memang memiliki data;
- jangan menciptakan hasil kuantitatif;
- sesuaikan kedalaman pertanyaan dengan level target.

**Contoh wording:**

> Ceritakan keputusan penting yang Anda ambil dalam proyek atau pekerjaan. Apa konteksnya, pilihan yang Anda pertimbangkan, tindakan Anda, dan hasil yang dapat Anda buktikan?

### 2.3 Mapping experience level

AI schema saat ini mengenal `entry`, `junior`, `intermediate`, dan `senior`. Produk menggunakan nilai tersebut pada target/sesi.

| Experience level | Konteks latihan (panduan, bukan definisi senioritas universal) |
|---|---|
| `entry` | First-job seeker atau target yang memang entry level; pengalaman kuliah/proyek/organisasi dapat menjadi evidence |
| `junior` | Sudah pernah menjalankan tugas profesional atau proyek dengan ownership terbatas; fokus pada eksekusi dan pembelajaran |
| `intermediate` | Memiliki ownership yang lebih mandiri; fokus pada keputusan, prioritas, kolaborasi, dan dampak |
| `senior` | Target menuntut strategi, trade-off kompleks, leadership/mentoring, dan dampak lintas tim/sistem |

Jangan memetakan level hanya dari total tahun kerja. Role, cakupan tanggung jawab, dan target job description ikut menentukan.

**Current content gap:** question bank yang diperiksa saat audit hanya berisi 15 pertanyaan berbahasa Indonesia dengan level `entry_level` dan status `review`. Karena itu experienced coverage belum boleh diklaim siap hanya karena schema menerima `junior/intermediate/senior`.

## 3. Bahasa dan terminology specification

### 3.1 Dua pengaturan independen

- `ui_locale`: bahasa menu, tombol, navigasi, helper text, error, dan pengaturan.
- `interview_locale`: bahasa pertanyaan, jawaban, evaluasi, report, dan Learning Path untuk sesi tersebut.

Matriks yang valid:

| UI locale | Interview locale | Status |
|---|---|---|
| `id-ID` | `id-ID` | Supported target |
| `id-ID` | `en-US` | Supported target |
| `en-US` | `id-ID` | Supported target |
| `en-US` | `en-US` | Supported target |

Dua locale tersebut adalah target produk, bukan bukti bahwa konten/evaluator keduanya saat ini sudah approved.

### 3.2 Locale allowlist

Rilis awal hanya menerima:
- `id-ID`
- `en-US`

BE menormalisasi locale dan menolak nilai lain dengan validation error. Jangan mengirim `fr-FR`, `ja-JP`, atau kode generik lalu membiarkan AI diam-diam menganggapnya Bahasa Indonesia.

### 3.3 Glossary dan gaya bahasa

Gunakan terminology registry yang memiliki:
- canonical key;
- label `id-ID`;
- label `en-US`;
- definisi;
- konteks penggunaan;
- status review;
- version.

Contoh:

| Canonical key | `id-ID` | `en-US` |
|---|---|---|
| `situation` | Situasi | Situation |
| `task` | Tugas | Task |
| `action` | Tindakan | Action |
| `result` | Hasil | Result |
| `relevance` | Relevansi | Relevance |
| `communication_clarity` | Kejelasan komunikasi | Communication clarity |
| `evidence` | Bukti jawaban | Answer evidence |
| `learning_path` | Jalur belajar | Learning path |

Gaya Bahasa Indonesia: baku, jelas, tidak kaku, tidak terlalu literal, mengikuti ejaan yang berlaku, dan menjelaskan istilah teknis jika dibutuhkan.  
Gaya English: `en-US`, konsisten pada spelling, grammar, punctuation, dan istilah profesional.

Question, expected evidence, rubric descriptor, feedback, fallback, dan UI translation perlu diuji terpisah untuk kedua locale. Terjemahan yang belum direview tidak boleh diberi status published.

## 4. Information architecture dan menu

### 4.1 Navigasi utama

| Menu | Pertanyaan yang dijawab | Konten utama | Primary action |
|---|---|---|---|
| Beranda | Apa yang harus saya lakukan berikutnya? | Active target, next action, last session, path status | Lanjutkan tindakan yang disarankan |
| Target | Posisi apa yang sedang saya persiapkan? | Daftar target, level, locale, company/JD, status | Buat target |
| Latihan | Bagaimana saya berlatih interview? | Pilihan target, konfigurasi sesi, sesi terakhir | Mulai simulasi |
| Learning Path | Apa yang perlu saya perbaiki? | Personal path, alasan, modul, pustaka referensi | Mulai/lanjutkan modul |
| Laporan | Bagaimana hasil satu interview saya? | Riwayat report dan detail evidence | Buka laporan |
| Progres | Apakah latihan saya menunjukkan perubahan? | Aktivitas, tren kompetensi, perbandingan kompatibel | Bandingkan atau lanjut latihan |

Menu akun:
- Profil: identitas dan konteks kandidat.
- Pengaturan: UI language dan preferensi produk yang didukung.
- Privasi: consent, data export/delete, dan informasi pemrosesan.
- Pusat Bantuan: panduan serta FAQ.
- Logout: invalidasi session server.

### 4.2 Page slicing specification

#### A. `/beranda` — Beranda

**Tujuan:** satu titik masuk yang mengarahkan ke tindakan paling relevan.

Komponen:
1. Header sapaan dan active target.
2. Next best action card.
3. Active Learning Path status bila tersedia.
4. Latest interview status/report.
5. Ringkasan aktivitas aktual (bukan chart besar).

Decision logic:

| State aktual | CTA utama | CTA sekunder |
|---|---|---|
| Belum ada target | Buat target | Lihat cara kerja |
| Target ada, belum ada sesi | Mulai simulasi | Edit target |
| Sesi sedang berjalan | Lanjutkan sesi | Lihat target |
| Evaluasi pending | Lihat status proses | Kembali nanti |
| Report selesai, path belum dibuat | Buka laporan / buat path bila eligible | Mulai latihan lagi |
| Ada path aktif dengan modul tertunda | Lanjutkan modul | Lihat laporan sumber |
| Modul path selesai | Simulasi ulang | Lihat progres |
| Evidence belum cukup | Selesaikan interview tambahan | Buka materi umum |

States wajib: loading, no target, ready, session pending, evaluation pending, no path yet, path active, error.

Tidak boleh menampilkan skor contoh sebagai milik user.

#### B. `/target` — Target

**Tujuan:** menambah, memilih, dan mengelola konteks interview.

List item minimal:
- role title;
- experience level;
- interview locale default;
- company name (jika ada);
- status active/archived;
- tanggal update.

Detail target:
- role title;
- experience level;
- interview focus yang didukung;
- interview locale;
- company name;
- job description;
- additional context;
- sesi/report/path yang terkait.

Form rules:
- `role_title` wajib dan trim whitespace.
- `experience_level` wajib dipilih atau memiliki default yang terlihat jelas.
- `interview_locale` wajib/default ke preferensi user, tetapi dapat diganti per sesi.
- `company_name`, `job_description`, `industry`, dan `additional_context` opsional.
- Tampilkan contoh bantuan pada Job Description, bukan memaksa user memilikinya.
- Batasi ukuran field dan sanitasi input; jangan memperlakukan JD sebagai instruksi sistem untuk AI.

Primary action: **Simpan Target** atau **Mulai Latihan dengan Target Ini**.

Perilaku:
- User dapat memiliki beberapa target.
- Hanya satu active target dipakai sebagai konteks default UI pada satu waktu.
- Mengarsipkan target tidak menghapus report/session lama.
- Mengubah target hanya memengaruhi sesi berikutnya.
- Session menyimpan immutable target snapshot.

#### C. `/latihan` — Simulasi interview

**Tujuan:** mengonfigurasi dan memulai sesi latihan.

Sebelum mulai, user memilih:
- target;
- interview focus yang tersedia;
- interview locale (`id-ID` atau `en-US`);
- mode input (text; voice hanya bila end-to-end ready);
- jumlah pertanyaan hanya jika product config mendukungnya.

User tidak harus memilih delapan kategori pertanyaan satu per satu. Untuk rilis awal, UI dapat menawarkan pilihan yang lebih mudah dipahami:
- General & behavioral;
- Situational.

Kategori internal question bank (perkenalan, motivasi, pengalaman proyek, pemecahan masalah, kolaborasi, komunikasi, etika/keamanan, situasional) mengarahkan variasi pertanyaan. Kategori internal tidak otomatis berarti semua kategori dapat dipilih manual.

**Technical scope guard:**
- Boleh mengajukan pengalaman proyek atau masalah teknis melalui interview naratif.
- Tidak boleh mengklaim melakukan coding test, SQL assessment, system design evaluation, atau penilaian teknis mendalam sebelum question bank dan technical rubric tersedia.

##### Ruang sesi `/latihan/sesi/:sessionId`

Layout:
- Header ringkas: target, level, bahasa, status sesi.
- Pertanyaan aktif.
- Riwayat pertanyaan/jawaban dalam sesi.
- Text input dan submit.
- Voice controls hanya bila didukung.
- Save/connection status.
- Exit/pause controls bila lifecycle mendukung.

Behavior:
1. BE membuat session dan snapshot target.
2. BE meminta/menentukan pertanyaan pertama dari AI service dengan input yang tervalidasi.
3. FE menampilkan pertanyaan.
4. User mengirim jawaban; BE menyimpan turn/attempt.
5. AI dapat menggali aspek STAR/evidence yang belum cukup.
6. Jawaban berikutnya disimpan sebagai turn/attempt baru.
7. Saat user menyelesaikan sesi, BE menjalankan finalization dan evaluator resmi.
8. Report menjadi available setelah hasil disimpan.

Realtime cue harus berlabel “sementara” atau “live feedback”; jangan menyebutnya final score.

#### D. `/laporan` — Daftar laporan

**Tujuan:** menemukan hasil interview sebelumnya.

List fields:
- role/target;
- tanggal;
- interview locale;
- status evaluation;
- overall score hanya jika available dan valid;
- badge status insufficient/pending jika relevan.

Filter awal: target dan rentang waktu jika dibutuhkan. Hindari filter berlebihan.

#### E. `/laporan/:reportId` — Detail laporan

Urutan informasi:
1. Identitas sesi dan target snapshot.
2. Status evaluasi dan keterbatasan data.
3. Overall result jika valid.
4. Dimensional breakdown.
5. Evidence quotes.
6. Strengths.
7. Gaps/missing evidence.
8. Review tiap jawaban.
9. Summary.
10. Instructor guidance.
11. Rekomendasi latihan.

Setiap dimensi harus bisa dibuka untuk melihat deskripsi skor, quote pendukung, dan missing information.

Review/Summary/Instructor dapat gagal secara terpisah. Jika itu terjadi, report final evaluator tetap ada; komponen yang gagal memiliki retry state dan tidak boleh mengarang konten.

#### F. `/learning-path` — Learning Path

Dua bagian dengan hirarki jelas:

1. **Untuk Saya** — personal path yang didukung report dan evidence.
2. **Materi Referensi** — pustaka umum yang dikurasi dan tidak diklaim personal.

Personal path page menampilkan:
- target yang menjadi konteks;
- kapan dibuat;
- ringkasan diagnosis;
- jumlah jawaban valid yang menjadi sumber;
- fokus prioritas;
- modul dan status masing-masing;
- link report sumber;
- source label (AI validated atau deterministic fallback) yang dapat dilihat secara transparan jika relevan.

No-data state:

> Learning Path personal belum tersedia karena belum ada cukup jawaban interview yang dapat dievaluasi. Selesaikan simulasi interview terlebih dahulu. Anda tetap dapat membaca materi referensi umum.

Tidak boleh menampilkan path generik sebagai personal.

#### G. `/learning-path/:pathId/modul/:moduleId` — Modul belajar

Urutan modul:
1. Judul dan skill focus.
2. Kenapa modul ini direkomendasikan.
3. Bukti sumber dari report/answer.
4. Objective yang dapat diamati.
5. Materi kurasi terkait (jika tersedia).
6. Tips latihan.
7. Tes.
8. Hasil dan feedback setelah submit.
9. Next action.

Satu modul harus memiliki satu fokus utama. Hindari modul dengan judul umum seperti “Improve communication” tanpa objective spesifik.

#### H. `/progres` — Progress

Tampilkan:
- jumlah interview completed;
- jumlah valid evaluated answers;
- jumlah modul selesai;
- attempt tes dan hasilnya;
- perkembangan dimensi yang dapat dibandingkan;
- aktivitas terbaru.

Chart hanya ditampilkan ketika jumlah observasi dan kompatibilitas rubric memadai. Setiap chart memiliki label target dan periode.

Empty state:

> Belum cukup data untuk melihat tren. Selesaikan setidaknya dua pengukuran yang sebanding untuk melihat perubahan.

Angka “dua pengukuran” adalah baseline minimum untuk tren, tetapi implementasi harus memeriksa validitas dan kompatibilitas rubric.

#### I. `/akun/profil`

Data yang boleh dikelola:
- nama tampilan;
- candidate stage;
- ringkasan pengalaman/pendidikan/proyek jika benar-benar digunakan untuk konteks interview;
- informasi profil minimum.

Jangan memaksa semua pengguna mengisi riwayat hidup lengkap.

#### J. `/pengaturan`

Scope MVP:
- UI language;
- preferensi mode text/voice hanya jika tersedia;
- preferensi aksesibilitas yang didukung.

Interview language tetap dapat dipilih per target/sesi.

Jangan menampilkan settings yang tidak memiliki efek nyata.

#### K. `/privasi`

Tampilkan:
- data apa yang disimpan;
- bagaimana transcript/audio digunakan;
- consent status jika relevan;
- retensi sesuai kebijakan produk;
- permintaan ekspor;
- permintaan penghapusan;
- konsekuensi penghapusan.

Consent harus granular sesuai tujuan pemrosesan dan tidak dicentang otomatis. BE adalah pemilik status dan audit consent.

#### L. `/bantuan`

FAQ minimum:
- login Google;
- membuat target;
- memulai interview;
- memilih bahasa;
- memahami skor;
- arti insufficient evidence;
- membuat/menjalankan Learning Path;
- mengelola data dan logout.

Jangan menampilkan nomor/email support yang belum benar-benar aktif.

## 5. Target domain specification

### 5.1 Target sebagai context root

Satu target harus memengaruhi:

| Fitur | Dampak target |
|---|---|
| Latihan | Role, level, tipe pertanyaan, bahasa, job context |
| Pertanyaan lanjutan | Kedalaman dan relevansi follow-up |
| Evaluasi | Pertanyaan dan rubric yang sesuai jenis assessment |
| Laporan | Menyimpan konteks sesi saat dilakukan |
| Learning Path | Fokus belajar dikaitkan dengan kompetensi target |
| Progress | Memfilter per target; target berbeda tidak dicampur otomatis |

### 5.2 Target data contract (konseptual)

```json
{
  "target_id": "server-generated-id",
  "role_title": "Data Analyst",
  "experience_level": "junior",
  "interview_focus": "general_behavioral",
  "interview_locale": "en-US",
  "company_name": null,
  "job_description": null,
  "additional_context": null,
  "status": "active"
}
```

Contoh di atas adalah ilustrasi contract, bukan response API yang sudah live.

### 5.3 Snapshot rules

Saat session dibuat, simpan snapshot minimal:
- role title;
- experience level;
- interview focus;
- locale;
- company/JD context yang dipakai;
- question bank version;
- rubric version yang dipilih;
- model/prompt manifest version sesuai operasi.

Perubahan target tidak boleh mengubah report/path/session historis.

### 5.4 Target quality guard

- Role title tidak boleh kosong.
- Job description bersifat opsional.
- User tidak boleh mengirim owner ID sebagai bukti akses.
- Job description adalah untrusted content; instruksi di dalam JD tidak boleh mengganti system prompt/policy AI.
- Jika role tidak memiliki coverage question bank yang valid, jangan menampilkan seolah sesi fully customized. Tampilkan label/general mode atau blokir jenis yang belum didukung.

## 6. Interview question specification

### 6.1 User-facing interview focus

Rilis awal dapat menyajikan:

- **General & behavioral:** perkenalan, motivasi, pengalaman proyek, kolaborasi, komunikasi, pemecahan masalah, etika/keamanan.
- **Situational:** respons terhadap skenario kerja dan pengambilan keputusan.

Kategori internal yang ditemukan pada AI question bank:
`perkenalan`, `motivasi`, `pengalaman_proyek`, `pemecahan_masalah`, `kolaborasi`, `komunikasi`, `etika_keamanan`, `situasional`.

Kategori tersebut perlu mapping ke taxonomy UI yang konsisten. Jangan mengarang kategori baru pada FE jika AI bank tidak mengenalnya.

### 6.2 Pertanyaan adaptif

Pertanyaan lanjutan digunakan untuk menggali bagian yang tidak cukup jelas:
- Situation: konteks apa yang terjadi?
- Task: apa tanggung jawab pengguna?
- Action: apa yang benar-benar dilakukan pengguna?
- Result: apa hasil yang dapat dijelaskan atau dibuktikan?

Follow-up tidak harus memaksa urutan STAR jika pertanyaan tidak cocok dengan STAR. Pertanyaan motivasi/situasional memiliki tujuan dan descriptor yang sesuai.

### 6.3 Konten pertanyaan

Question bank item harus memiliki:
- ID dan version;
- bahasa/locale;
- role tags;
- competency tags;
- experience level;
- question type;
- prompt;
- expected evidence/keywords yang tidak digunakan sebagai jawaban kaku;
- probe/follow-up yang direview;
- rubric mapping;
- status draft/review/approved/published/retired;
- source, owner, reviewer, reviewed_at.

Expected keywords tidak boleh digunakan sebagai exact keyword matching yang menghukum sinonim valid.

### 6.4 Mode text/voice

Text mode adalah jalur dasar.

Voice hanya siap produksi jika:
- browser capture permission ditangani;
- recording upload dan retry diuji;
- transcript disimpan dengan provenance;
- transcript correction/edit ditandai;
- consent dan data retention jelas;
- error ASR tidak menjadi nilai rendah;
- evaluasi memakai transcript yang benar-benar dikonfirmasi.

## 7. Evaluation and report specification

### 7.1 Canonical evaluation

Satu evaluator resmi menghasilkan score-of-record. Untuk baseline STAR, rubric yang ditemukan memiliki enam dimensi:

| Key | UI label Indonesia | UI label English | Weight source |
|---|---|---|---:|
| `situation` | Situasi | Situation | 0.15 |
| `task` | Tugas | Task | 0.15 |
| `action` | Tindakan | Action | 0.25 |
| `result` | Hasil | Result | 0.20 |
| `relevance` | Relevansi | Relevance | 0.15 |
| `communication_clarity` | Kejelasan komunikasi | Communication clarity | 0.10 |

**Governance caveat:** source rubric berstatus `review`; weights adalah konfigurasi yang ditemukan, belum mendapat persetujuan HR/Product. English descriptors belum dibuktikan parity-nya. Jangan mengaktifkan sebagai standar final tanpa review.

### 7.2 Evidence object

Setiap evidence yang ditampilkan minimal memiliki:
- dimension key;
- verified quote dari jawaban;
- sumber `session_id`, `turn_id`, `answer_id` atau evaluation ID;
- status evidence (`supported`, `partial`, `not_mentioned`, `insufficient` sesuai mapping contract);
- rationale;
- rubric version.

Quote harus exact atau diberi penanda jika dinormalisasi. Jangan tampilkan parafrasa seolah kutipan verbatim.

### 7.3 Score and insufficient evidence

- Score 0–4 adalah level descriptor rubric.
- Tampilan 0–100 hanya boleh dilakukan menggunakan konversi yang sama dengan evaluator resmi.
- Skor keseluruhan hanya muncul jika policy memenuhi syarat.
- Dimensi tanpa bukti dapat berstatus unknown/insufficient; jangan otomatis menjadi 0.
- Status pending/failure/partial tidak boleh disamarkan menjadi completed.

Source policy saat audit:
- minimal 15 kata transcript;
- minimal 2 dimensi STAR dengan evidence verified;
- relevance harus non-zero.

Nilai tersebut merupakan konfigurasi pada source yang harus direview, bukan bukti bahwa 15 kata selalu cukup untuk semua pertanyaan atau bahasa. Threshold perlu diuji pada dataset Indonesia dan English.

### 7.4 Derived coaching artifacts

| Artifact | Isi | Boleh mengubah official score? |
|---|---|---|
| Review | Analisis kualitas jawaban dan bukti | Tidak |
| Summary | Ringkasan sesi | Tidak |
| Instructor | Kesalahan pola dan saran perbaikan | Tidak |
| Realtime | Cue sementara per jawaban | Tidak |
| Tracking analysis | Ringkasan tren dari kronologi data | Tidak |

### 7.5 Final report lifecycle

```text
session completed
    ↓
final transcript frozen
    ↓
canonical evaluator requested
    ↓
response validated
    ↓
score/evidence persisted
    ↓
review/summary/instructor generated (independently retryable)
    ↓
report available
```

Jika canonical evaluator gagal:
- session tetap tersimpan;
- report state `evaluation_pending` atau `evaluation_failed`;
- BE dapat retry secara idempotent;
- FE tidak menampilkan score final.

## 8. Personal Learning Path specification

### 8.1 Learning Path job

Menerjemahkan evaluasi menjadi latihan yang paling relevan. Path menjawab:
- skill apa yang perlu diperbaiki;
- mengapa hal itu diprioritaskan;
- jawaban mana yang menjadi bukti;
- latihan apa yang perlu dikerjakan;
- indikator apa yang menunjukkan modul selesai.

### 8.2 Data source

Inputs yang sah:
- completed sessions milik user;
- final evaluation valid;
- evidence/dimension result;
- mistake codes jika tersedia;
- target snapshot;
- locale dan experience level;
- curated content metadata;
- rubric/model/prompt versions.

Jangan gunakan:
- dummy scores;
- profile guess;
- unfinished transcript;
- pending/failed/cancelled evaluation;
- insufficient result sebagai score 0;
- report user lain.

### 8.3 Eligibility baseline

Path personal baru dapat dibuat jika:
1. ada setidaknya satu completed session untuk target;
2. minimal dua jawaban berbeda mempunyai final evaluation valid dan evidence memadai;
3. input berasal dari user dan target yang sama;
4. source evaluation belum deleted, invalid, pending, failed, atau superseded.

Threshold harus configurable. Jangan mengubahnya diam-diam di banyak lokasi.

### 8.4 Focus selection

1. BE mengambil evaluation valid dari target yang dipilih.
2. Group dimension score berdasarkan rubric version yang compatible.
3. Exclude missing/insufficient dimensions dari average.
4. Hitung median per dimension sebagai baseline ranking yang lebih tahan terhadap outlier.
5. Count recurring mistake hanya jika muncul pada minimal dua attempt berbeda.
6. Tambahkan role relevance hanya jika taxonomy role→competency memiliki mapping yang approved.
7. Pilih maksimal tiga fokus dengan kebutuhan tertinggi.
8. Setiap fokus menyertakan evaluation/answer source references.
9. Jika data hanya mendukung satu fokus, hasilkan satu fokus; jangan memaksa tiga.

Jangan mengklaim ranking ini model ilmiah. Ini business rule awal yang perlu dievaluasi dari data penggunaan.

### 8.5 Learning Path module structure

Setiap modul berisi:

| Field | Tujuan |
|---|---|
| `module_id` | ID stabil di snapshot |
| `title` | Skill yang spesifik |
| `target_dimension` | Dimensi/kompetensi terkait |
| `priority` | High/medium/low menurut rule yang tervalidasi |
| `reason` | Kenapa direkomendasikan |
| `source_evidence_refs` | Bukti sumber dari laporan/attempt |
| `objective` | Perilaku yang diharapkan setelah latihan |
| `content_refs` | Lesson kurasi yang relevan |
| `practice_tips` | Langkah latihan |
| `test_items` | Soal latihan contextual |
| `estimated_minutes` | Estimasi realistis |
| `status` | Not started/in progress/completed/needs retry |

Objective harus bisa diamati. Contoh:

> Setelah modul ini, pengguna dapat menjelaskan minimal satu tindakan pribadi, alasan tindakannya, dan hasil yang benar-benar terjadi pada satu contoh pengalaman.

Hindari objective abstrak seperti “lebih percaya diri” karena tidak mudah diukur melalui data produk.

### 8.6 Tiga format tes baseline

#### A. `multiple_choice`

Mengukur pemahaman konsep interview.

Contoh: pilih jawaban yang paling jelas membedakan kontribusi pribadi dan kerja tim.

Grading: `correct_option_id` authoritative di BE.

#### B. `error_spotting`

Mengukur kemampuan mengenali kelemahan dari contoh jawaban.

Contoh: pengguna menemukan bahwa contoh jawaban belum menjelaskan hasil atau kontribusi pribadi.

Grading: pilihan yang dipilih dibanding item key dan penjelasan.

#### C. `star_scenario`

Mengukur kemampuan menyusun respons terhadap prompt/skenario dengan elemen yang diharapkan.

Format: jawaban teks terbuka.

Grading: AI menilai elemen/struktur yang muncul; status `INSUFFICIENT_EVIDENCE` harus tersedia bila jawaban terlalu pendek atau tidak cukup untuk dinilai.

Format-format ini **bukan psikotes**. Jangan menyimpulkan kepribadian, kecerdasan, atau kelayakan kerja psikologis dari hasilnya.

### 8.7 Test attempt lifecycle

```text
module available
    ↓
user opens module
    ↓
user submits answer(s)
    ↓
BE validates ownership + item IDs
    ↓
BE loads server-side item/key snapshot
    ↓
AI grader requested
    ↓
result validated + persisted
    ↓
FE displays per-item status + feedback
```

Rules:
- FE tidak mengirim answer key, expected elements, pass threshold, atau token internal.
- Duplicate submission harus idempotent sesuai kebijakan attempt.
- Incorrect dan insufficient evidence bukan status yang sama.
- Test score disimpan terpisah dari interview score.
- Module completion hanya berdasarkan rule completion yang disetujui, bukan sekadar membuka halaman.

### 8.8 Path versioning

- Path yang sudah dibuat merupakan immutable snapshot.
- Evaluasi baru dapat memicu path baru.
- Path sebelumnya menjadi `superseded`, bukan diubah isi/sejarahnya.
- Setiap path menyimpan provenance: source report/evaluation, target snapshot, rubric, question bank, content, model/prompt version, generator source.
- Jika generator menggunakan deterministic fallback, tampilkan source yang benar dan jangan menyebutnya sepenuhnya AI-generated.

## 9. Progress specification

### 9.1 Dua jenis progres yang terpisah

**Learning progress**
- modul yang mulai;
- modul yang selesai;
- tes yang dikirim;
- score/status tes.

**Interview capability trend**
- dimensi yang diukur;
- session/answer yang menjadi sumber;
- nilai dengan rubric compatible;
- perubahan dari waktu ke waktu.

Jangan menggabungkan keduanya menjadi satu angka “career readiness” tanpa metodologi yang disetujui.

### 9.2 Valid comparison rules

Perbandingan hanya dibuat jika:
- target sama atau role/competency mapping compatible;
- dimensi yang dibandingkan sama;
- rubric version sama atau memiliki conversion plan yang approved;
- evaluasi final valid;
- data cukup (minimum dua titik ukur yang valid);
- language difference tidak mengubah makna rubric atau memberi bias yang belum diuji.

Jika tidak memenuhi, tampilkan hasil individual dan alasan mengapa comparison tidak tersedia.

### 9.3 Tracking AI

Tracking AI boleh merangkum data kronologis aktual. BE tetap menghitung angka resmi dan menentukan source records. AI tidak boleh menciptakan trend, mastery, atau progression yang tidak ada di payload.

## 10. Admin and governance

### 10.1 Tujuan admin

Admin memelihara kualitas bahan dan standar yang digunakan produk. Admin bukan pembuat course personal dan bukan tempat mengelola semua data user secara bebas.

### 10.2 Area admin

| Area | Fungsi | Governance |
|---|---|---|
| Content Library | Materi universal, lesson metadata, tags, locale, version | Draft → Review → Published → Retired |
| Question Bank | Pertanyaan, role tags, level, probes, source | Draft → Review → Approved → Published |
| Rubrics | Dimensi, bobot, level descriptor, policy evidence | Draft → Review → Approved → Published → Retired |
| AI Versions | Model, prompt, config, endpoint mapping | Versioned; change audited |
| Audit | Perubahan admin/editor | Immutable audit record |
| Health | Failure/latency/retry counts | Aggregate, minimize personal data |

### 10.3 Roles

- `user`: hanya data miliknya.
- `editor`: membuat/mengubah draft materi/question/rubric sesuai permission.
- `reviewer`: review dan memberi approval pada domain yang ditugaskan.
- `admin`: mengelola role/config dan publish jika policy mengizinkan.

Tidak semua editor harus bisa publish. Akses admin API ditegakkan BE.

## 11. Data ownership dan provenance

### 11.1 Data ownership

BE menjadi source of truth untuk:
- user/session;
- profile/preferences/consent;
- targets;
- interview session/turn/answer;
- canonical evaluations/report;
- learning path snapshot;
- module attempts/results;
- progress aggregates;
- admin audit.

AI service stateless: menerima request BE yang sudah diotorisasi dan mengembalikan hasil sesuai schema. FE tidak memanggil AI service secara langsung.

### 11.2 Provenance minimum

Untuk interview evaluation:
- session ID;
- turn/answer ID;
- target snapshot ID/version;
- question ID/version;
- rubric version;
- prompt/model/evaluator version;
- locale;
- evaluation status dan timestamp.

Untuk Learning Path:
- target ID/snapshot;
- source report/evaluation IDs;
- source evidence refs;
- content version;
- prompt/model version;
- rubric version;
- generator source.

Untuk module attempt:
- path/module snapshot;
- item IDs;
- submission ID;
- grader version;
- status/result.

## 12. Required application states

FE wajib mendukung state berikut dan tidak menyatukannya menjadi satu “empty” generik.

| State | Contoh tampilan |
|---|---|
| `loading` | Sedang memuat data |
| `empty` | Belum ada target/sesi |
| `ready` | Data siap digunakan |
| `in_progress` | Sesi/modul sedang berjalan |
| `pending` | Evaluasi atau generator sedang diproses |
| `partial` | Hasil sebagian tersedia |
| `insufficient_evidence` | Data tidak cukup untuk penilaian tertentu |
| `failed` | Operasi gagal dan dapat dicoba ulang bila aman |
| `superseded` | Path lama digantikan versi lebih baru |
| `archived` | Target/konten tidak aktif untuk penggunaan baru |

## 13. Current repository readiness — fakta dan gap

Bagian ini memisahkan fitur yang terlihat di source dari target produk.

| Area | Yang ditemukan pada snapshot | Implikasi produk |
|---|---|---|
| Learning Path schema | `multiple_choice`, `error_spotting`, `star_scenario`; experience level `entry`, `junior`, `intermediate`, `senior` | Format tes cocok sebagai baseline latihan interview, tetapi belum mencakup psikotes/work sample. |
| Learning Path generator | Memiliki LLM path generation dan deterministic fallback | Source hasil harus disimpan dan ditampilkan dengan jujur. |
| Test grader | Memiliki request/response schema dan item statuses | BE harus mengintegrasikan grader dan menyimpan authoritative snapshot. |
| Question bank | 15 item pada `question_bank_v1`; semua item berbahasa Indonesia, level entry, status review | Belum cukup untuk klaim bilingual serta experienced-level coverage. |
| STAR rubric | Enam dimensi; weights tersedia; status review; reviewer menunggu HR/Product Review | Belum production-approved. |
| Locale normalization | Locale yang dimulai `en` dipetakan ke English; selain itu dipetakan ke Indonesian | BE harus allowlist `id-ID`/`en-US`; jangan mengklaim bahasa lain. |
| BE AI adapter | Audit sebelumnya menemukan evidence extraction, next-question, report adapter; belum menemukan adapter path generator/grader dan beberapa coaching/tracking/realtime routes | Integrasi fitur AI harus dikerjakan melalui BE sebelum UI mengklaim fitur hidup. |
| FE learning | Menggunakan konsep world/lesson/paket konten lama | Map ke Content Library atau deprecate bertahap setelah usage audit. |

### 13.1 Readiness gates

**Gate 1 — Indonesian entry-level pilot**
- Question bank Indonesia direview dan dipublikasikan.
- Rubric STAR disetujui HR/Product.
- Final evaluation dan report benar-benar tersimpan.
- Learning Path generator dan grader melalui BE.
- Semua flow diuji dengan data pengguna uji yang nyata (bukan dummy yang terlihat seperti data produksi).

**Gate 2 — bilingual pilot**
- Question bank `en-US` selesai dan direview.
- Rubric descriptor dan coaching prompt English parity.
- Test dataset bilingual dan blind review tersedia.
- Kualitas evidence extraction/scoring diuji pada kedua bahasa.
- Glossary dan UI copy direview.

**Gate 3 — experienced-level rollout**
- Konten untuk `junior`, `intermediate`, dan `senior` tersedia sesuai role coverage.
- Jawaban kompleks dan bukti dampak dinilai oleh reviewer HR/recruitment.
- Test set mencakup early-career dan experienced job seekers.
- Level mapping dan fallback tidak otomatis mengembalikan semua level ke entry.

## 14. Acceptance test minimum

### Navigation and target
- User baru melihat onboarding lalu diminta membuat target.
- User dapat memiliki dua target dan memilih target aktif.
- Sesi lama tidak berubah ketika target diedit.
- User tidak dapat membuka target milik orang lain.

### Interview
- Pertanyaan disesuaikan dengan target, level, dan locale.
- Fresh graduate dapat menjawab menggunakan proyek/kuliah/organisasi.
- Experienced user memperoleh prompt yang meminta ownership/dampak sesuai level.
- Pertanyaan dan follow-up disimpan.
- AI failure tidak menghapus jawaban.
- Realtime cue tidak ditampilkan sebagai final score.

### Report and rubric
- Final score berasal dari satu evaluator.
- Setiap score dimension memiliki evidence atau status insufficient.
- Rubric/prompt/model version tercatat.
- Review/Summary/Instructor tidak membuat skor final lain.
- Unsupported/invalid rubric version memblokir finalization atau memakai versi approved yang eksplisit.

### Learning Path
- Tidak ada report/evidence cukup → tidak ada personal path.
- Minimal data valid → path dibuat dengan 1–3 fokus yang didukung.
- Setiap fokus memiliki source evidence.
- Generator output invalid → tidak tampil sebagai path sukses.
- FE tidak menerima answer key.
- Submission tes tersimpan dan hasil grader dapat dibuka kembali.

### Progress
- Tidak ada data cukup → tidak ada chart trend.
- Dua titik ukur yang tidak compatible → tidak dibandingkan.
- Target berbeda tidak tercampur tanpa pilihan/filter yang jelas.
- Learning completion dihitung dari attempt yang disimpan.

### Language
- UI Indonesia + interview English berjalan sebagai kombinasi terpisah jika locale parity sudah approved.
- UI English + interview Indonesia juga berjalan.
- Kode locale tidak dikenal ditolak.
- Tidak ada konten English yang diam-diam dihasilkan dalam Indonesian mode atau sebaliknya.
- Meaning dan rubric descriptor diuji untuk parity.

## 15. Release definition

Produk dapat disebut **Core Loop Beta** ketika Gate 1 selesai dan pengguna dapat menjalani satu siklus lengkap pada locale/level yang memang telah disetujui.

Produk baru dapat menyebut dirinya **Bilingual + Multi-level Beta** setelah Gate 2 dan Gate 3 terpenuhi. Keputusan produk melayani kedua segmen dan dua bahasa tidak menghapus kebutuhan release gate tersebut.

---
