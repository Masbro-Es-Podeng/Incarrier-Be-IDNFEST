# INKARIER — Kontrak Integrasi Adaptive Interview (BE ↔ AI/ML)

> **Status dokumen:** **USULAN KONTRAK (PROPOSED)** — perlu dikonfirmasi dan diimplementasikan oleh tim AI/ML pada service FastAPI eksternal. Endpoint internal `POST /internal/v1/interview/next-question` **belum dianggap tersedia** sampai layanan AI/ML asli selesai dibangun dan lolos uji integrasi end-to-end.

---

## 1. Tujuan Adaptive Interview INKARIER

INKARIER adalah **AI Interview Simulator** yang mensimulasikan wawancara kerja profesional — bukan bank soal statis, bukan generator daftar pertanyaan batch, dan bukan chatbot tanya-jawab tanpa konteks.

Dalam mode **AI-only adaptive interview**:
- Pengguna memilih target pekerjaan bebas, perusahaan (opsional), job description (opsional), jenis wawancara, bahasa, cara menjawab (`text` / `voice`), serta batas maksimum jumlah pertanyaan (`1–30`).
- **AI/ML menjadi satu-satunya sumber pertanyaan** untuk setiap sesi baru.
- Pertanyaan diberikan **satu per satu** mengikuti alur percakapan: setiap pertanyaan berikutnya harus mempertimbangkan konteks pekerjaan, profil kandidat, seluruh riwayat percakapan (`conversation_history`), dan hasil evaluasi jawaban sebelumnya.
- Tujuan akhirnya adalah melatih pengguna menghadapi dinamika wawancara nyata (follow-up, klarifikasi, pendalaman bukti, dan perpindahan kompetensi), bukan menghafal daftar soal.

---

## 2. Pembagian Tanggung Jawab

| Layer | Tanggung Jawab Utama | Yang TIDAK Boleh Dilakukan |
| :--- | :--- | :--- |
| **Frontend (FE)** | UI pengaturan sesi (tanpa pilihan sumber soal), UI ruang wawancara video call (Rina kiri, kamera lokal kanan, CC, mic, kamera, jeda, akhiri), browser STT/TTS sementara, review & edit transkrip, menampilkan status & error AI, menampilkan laporan. | Tidak memanggil FastAPI langsung, tidak menyimpan/mengirim raw video kamera, tidak membuat logika ML/scoring, tidak membuat fallback pertanyaan/skor statis. |
| **Backend (BE)** | Autentikasi, ownership user, pembuatan & transisi sesi, menegakkan batas maksimum pertanyaan (`max_questions`, termasuk follow-up), gate evaluasi sebelum pertanyaan berikutnya, concurrency & idempotency (`Idempotency-Key` + row lock), pengiriman konteks minimal ke AI/ML, validasi strict schema (Zod), validasi `parent_turn_id`, penyimpanan turn/attempt/transcript/evaluation/report, evidence verification kutipan transkrip, audit log. | Tidak membuat pertanyaan pengganti statis saat AI gagal, tidak membuat skor/evidence/report palsu, tidak mengambil alih logika AI/ML, tidak membocorkan data sensitif yang tidak relevan (email, password, token, raw audio/video). |
| **AI/ML (FastAPI)** | Menghasilkan **tepat satu pertanyaan** berikutnya (`POST /internal/v1/interview/next-question`), menentukan kapan perlu follow-up vs pindah kompetensi, menghindari pertanyaan berulang, menyesuaikan kesulitan dengan level pengalaman, menangani jawaban singkat/ambigu/tidak relevan, serta tetap menjalankan endpoint evaluasi & laporan (`POST /internal/v1/evidence-extractions`, `POST /internal/v1/interview/reports`). | Tidak menentukan atau melewati batas `max_questions` (BE yang menegakkan batas), tidak mengklaim mengetahui pertanyaan internal HRD perusahaan tertentu tanpa sumber valid, tidak mengarang fakta tentang kandidat yang tidak ada di profil atau transkrip. |

---

## 3. Endpoint Internal AI/ML yang Diperlukan

Base URL dan API key dikonfigurasi di BE melalui environment variable `AI_SERVICE_BASE_URL` dan `AI_SERVICE_API_KEY`.

| Endpoint | Status | Fungsi |
| :--- | :--- | :--- |
| `POST /internal/v1/interview/next-question` | **USULAN (Baru)** | Menghasilkan **1 pertanyaan adaptif** (pembuka, follow-up, atau kompetensi berikutnya). |
| `POST /internal/v1/evidence-extractions` | Eksisting (v1) | Evaluasi satu jawaban (`attempt`) dan ekstraksi bukti kutipan STAR. |
| `POST /internal/v1/interview/reports` | Eksisting / Usulan v2 | Menyusun ringkasan laporan akhir sesi dari seluruh giliran yang tersimpan. |
| `POST /internal/v1/interview/questions` | **Deprecated (Legacy)** | Kontrak batch lama; tidak lagi dipanggil oleh BE untuk sesi baru. |

### Header Autentikasi & Tracing (BE → AI/ML)

```http
Content-Type: application/json
Authorization: Bearer <AI_SERVICE_API_KEY>
X-Request-Id: <uuid-request-id>
Idempotency-Key: <idempotency-key>
```

---

## 4. Kontrak `POST /internal/v1/interview/next-question`

BE memvalidasi request dan response menggunakan **Zod `.strict()` schema** (`aiNextQuestionRequestSchema` dan `aiNextQuestionResponseSchema` pada `src/services/ai-service.client.ts`). Properti tambahan yang tidak ada di schema akan ditolak dengan error `AI_SERVICE_INVALID_RESPONSE` (HTTP `502`).

### 4.1 Request JSON (Lengkap)

#### Contoh 1 — Pertanyaan Pertama (`conversation_history` kosong)

```json
{
  "request_id": "req-01941234-abcd-7000-8000-000000000001",
  "session_id": "7f3a1b2c-4d5e-4f6a-8b9c-0d1e2f3a4b5c",
  "locale": "id-ID",
  "max_questions": 5,
  "current_question_count": 0,
  "interview_context": {
    "target_role": "Backend Engineer",
    "company_name": "PT Nusantara Digital",
    "job_description": "Membangun REST API dengan TypeScript, PostgreSQL, dan mengelola performa query.",
    "experience_level": "beginner",
    "interview_type": "technical",
    "additional_context": "Wawancara tahap awal untuk lulusan baru."
  },
  "candidate_profile": {
    "education_context": "S1 Teknik Informatika",
    "major": "Teknik Informatika",
    "work_experience": null,
    "organization_experience": "Divisi Teknologi Himpunan Mahasiswa",
    "project_experience": "Membangun API pendaftaran event kampus dengan Node.js dan PostgreSQL.",
    "highlighted_skills": ["TypeScript", "PostgreSQL", "REST API"]
  },
  "conversation_history": []
}
```

#### Contoh 2 — Pertanyaan Berikutnya (Dengan Riwayat & Hasil Evaluasi)

```json
{
  "request_id": "req-01941234-abcd-7000-8000-000000000002",
  "session_id": "7f3a1b2c-4d5e-4f6a-8b9c-0d1e2f3a4b5c",
  "locale": "id-ID",
  "max_questions": 5,
  "current_question_count": 1,
  "interview_context": {
    "target_role": "Backend Engineer",
    "company_name": "PT Nusantara Digital",
    "job_description": "Membangun REST API dengan TypeScript, PostgreSQL, dan mengelola performa query.",
    "experience_level": "beginner",
    "interview_type": "technical",
    "additional_context": "Wawancara tahap awal untuk lulusan baru."
  },
  "candidate_profile": {
    "education_context": "S1 Teknik Informatika",
    "major": "Teknik Informatika",
    "work_experience": null,
    "organization_experience": "Divisi Teknologi Himpunan Mahasiswa",
    "project_experience": "Membangun API pendaftaran event kampus dengan Node.js dan PostgreSQL.",
    "highlighted_skills": ["TypeScript", "PostgreSQL", "REST API"]
  },
  "conversation_history": [
    {
      "turn_id": "a1111111-1111-4111-8111-111111111111",
      "turn_order": 1,
      "question_text": "Ceritakan pengalamanmu membangun API pendaftaran event kampus dengan PostgreSQL, terutama bagian yang paling menantang.",
      "question_type": "experience",
      "is_follow_up": false,
      "parent_turn_id": null,
      "transcript": "Waktu event kampus, API sempat lambat waktu banyak peserta daftar barengan. Saya akhirnya tambah index di PostgreSQL dan perbaiki query.",
      "evaluation_status": "INSUFFICIENT_EVIDENCE",
      "evaluation_summary": "Aksi teknis sudah disebutkan, tetapi dampak terukur dan cara mengidentifikasi bottleneck belum jelas.",
      "overall_score": 58,
      "missing_aspects": [
        "Proses investigasi atau alat yang digunakan belum dijelaskan.",
        "Hasil atau metrik sebelum dan sesudah optimasi belum disebutkan."
      ],
      "relevant_evidence": [
        {
          "dimension": "ACTION",
          "quote": "Saya akhirnya tambah index di PostgreSQL dan perbaiki query.",
          "rationale": "Menunjukkan langkah teknis konkret yang dilakukan kandidat."
        }
      ]
    }
  ]
}
```

### 4.2 Response JSON (Satu Pertanyaan — Wajib)

```json
{
  "request_id": "req-01941234-abcd-7000-8000-000000000002",
  "question": {
    "question_text": "Menarik, tadi kamu menyebut menambahkan index di PostgreSQL saat API lambat. Bagaimana kamu memastikan bagian mana yang menjadi penyebab lambatnya, dan apakah ada perubahan waktu respons setelah perbaikan tersebut?",
    "question_type": "problem_solving",
    "level": "junior",
    "competency_tags": ["database_optimization", "debugging", "result"],
    "probes": [
      "Apakah kamu memakai EXPLAIN ANALYZE atau log slow query?",
      "Seberapa besar perbedaan waktu respons sebelum dan sesudah?"
    ],
    "is_follow_up": true,
    "parent_turn_id": "a1111111-1111-4111-8111-111111111111",
    "question_version": "adaptive-q-v1"
  },
  "prompt_version": "rina-adaptive-prompt-v1",
  "model_manifest_version": "rina-llm-v1"
}
```

> **Penting:** Response **WAJIB** mengembalikan satu objek `question`, **bukan** array `questions`. Response berbentuk array batch akan ditolak oleh BE (`502 AI_SERVICE_INVALID_RESPONSE`).

---

## 5. Schema dan Tipe Data

### 5.1 Request Schema

| Field | Tipe | Wajib | Keterangan |
| :--- | :--- | :--- | :--- |
| `request_id` | `string` (min 1) | Ya | ID tracing dari BE; harus dikembalikan identik pada response. |
| `session_id` | `string` (UUID) | Ya | ID sesi wawancara. |
| `locale` | `string` (min 2) | Ya | Bahasa wawancara (`"id-ID"` atau `"en-US"`). |
| `max_questions` | `integer` (`1..30`) | Ya | Batas maksimum total pertanyaan sesi **termasuk follow-up**. |
| `current_question_count` | `integer` (`0..30`) | Ya | Jumlah pertanyaan yang sudah dibuat saat ini (`0` untuk pertanyaan pertama). |
| `interview_context.target_role` | `string` (min 1) | Ya | Posisi target yang dipilih pengguna. |
| `interview_context.company_name` | `string \| null` | Ya | Nama perusahaan opsional. |
| `interview_context.job_description` | `string \| null` | Ya | Job description opsional (maks. 10.000 karakter di BE). |
| `interview_context.experience_level` | `string` | Ya | `none \| beginner \| intermediate \| advanced`. |
| `interview_context.interview_type` | `string` | Ya | `general \| hr \| behavioral \| technical \| case_study \| mixed`. |
| `interview_context.additional_context` | `string \| null` | Ya | Konteks tambahan opsional dari pengguna. |
| `candidate_profile.education_context` | `string \| null` | Ya | Ringkasan pendidikan. |
| `candidate_profile.major` | `string \| null` | Ya | Jurusan. |
| `candidate_profile.work_experience` | `string \| null` | Ya | Ringkasan pengalaman kerja. |
| `candidate_profile.organization_experience` | `string \| null` | Ya | Ringkasan pengalaman organisasi. |
| `candidate_profile.project_experience` | `string \| null` | Ya | Ringkasan pengalaman proyek. |
| `candidate_profile.highlighted_skills` | `string[]` | Ya | Daftar keahlian yang ditonjolkan kandidat. |
| `conversation_history` | `ConversationHistoryItem[]` | Ya | Riwayat seluruh turn yang sudah terjadi secara kronologis. |

**Data yang sengaja TIDAK dikirim ke AI/ML (data minimization):** email, nama lengkap (kecuali disebut sendiri oleh pengguna di transkrip), password hash, token/cookie sesi, nomor telepon, IP address, raw audio, raw video kamera.

#### `ConversationHistoryItem`

| Field | Tipe | Wajib | Keterangan |
| :--- | :--- | :--- | :--- |
| `turn_id` | `string` (UUID) | Ya | ID unik turn; gunakan nilai ini untuk `parent_turn_id` bila follow-up. |
| `turn_order` | `integer` (≥ 1) | Ya | Urutan pertanyaan (1, 2, 3, ...). |
| `question_text` | `string` | Ya | Teks pertanyaan yang diajukan Rina. |
| `question_type` | `string` | Ya | Jenis pertanyaan turn tersebut. |
| `is_follow_up` | `boolean` | Ya | Apakah turn tersebut merupakan follow-up. |
| `parent_turn_id` | `string \| null` | Ya | Turn induk jika `is_follow_up: true`. |
| `transcript` | `string \| null` | Ya | Transkrip jawaban terakhir yang sudah dievaluasi. |
| `evaluation_status` | `string \| null` | Ya | `SUFFICIENT \| INSUFFICIENT_EVIDENCE \| null`. |
| `evaluation_summary` | `string \| null` | Ya | Ringkasan feedback evaluasi terakhir. |
| `overall_score` | `number (0..100) \| null` | Ya | Skor evaluasi AI bila tersedia; `null` bila tidak ada. |
| `missing_aspects` | `string[]` | Ya | Aspek STAR/kompetensi yang belum muncul pada jawaban. |
| `relevant_evidence` | `Array<{ dimension, quote, rationale }>` | Ya | Maks. 6 kutipan terverifikasi yang relevan untuk konteks follow-up. |

### 5.2 Response Schema

| Field | Tipe | Wajib | Nilai / Batasan |
| :--- | :--- | :--- | :--- |
| `request_id` | `string` (min 1) | Ya | Harus cocok dengan request. |
| `question.question_text` | `string` (trim, min 1) | Ya | Satu pertanyaan jelas dan profesional dalam `locale` yang diminta. |
| `question.question_type` | enum | Ya | `introduction \| motivation \| experience \| problem_solving \| collaboration \| communication \| ethics_safety \| situational` |
| `question.level` | enum | Ya | `entry \| junior \| intermediate \| senior` |
| `question.competency_tags` | `string[]` | Ya | Tag kompetensi yang diukur (contoh: `["star", "problem_solving"]`). |
| `question.probes` | `string[]` | Ya | 0–3 petunjuk singkat untuk kandidat (bukan bocoran jawaban). |
| `question.is_follow_up` | `boolean` | Ya | Harus `false` jika `current_question_count === 0`. |
| `question.parent_turn_id` | `string (UUID) \| null` | Opsional | Wajib merujuk pada `turn_id` yang ada di `conversation_history` bila `is_follow_up: true`. BE menolak ID asing (`502`). |
| `question.question_version` | `string \| null` | Opsional | Versi pertanyaan/template untuk audit. |
| `prompt_version` | `string \| null` | Opsional | Versi prompt sistem yang digunakan. |
| `model_manifest_version` | `string \| null` | Opsional | Versi model/manifest AI yang digunakan. |

---

## 6. Panduan Perilaku Adaptif untuk AI/ML

### 6.1 Cara Menggunakan `conversation_history`
- Saat `conversation_history` kosong (`current_question_count === 0`), ajukan pertanyaan pembuka yang natural dan relevan terhadap `target_role`, `interview_type`, dan `candidate_profile`.
- Saat `conversation_history` berisi ≥ 1 turn, **wajib membaca** `transcript`, `evaluation_status`, `missing_aspects`, dan `relevant_evidence` dari giliran sebelumnya sebelum menentukan pertanyaan.
- Jangan mengajukan ulang pertanyaan yang substansinya sudah ditanyakan pada turn sebelumnya.

### 6.2 Cara Menentukan Follow-Up vs Kompetensi Berikutnya
- **Pilih `is_follow_up: true`** (dan isi `parent_turn_id` dengan `turn_id` yang digali) ketika:
  - `evaluation_status === "INSUFFICIENT_EVIDENCE"` dan masih ada ruang pertanyaan yang cukup (`current_question_count < max_questions`).
  - Jawaban kandidat menyebut klaim/tindakan menarik tetapi belum menjelaskan **bagaimana** (`ACTION`) atau **dampaknya** (`RESULT`).
  - Jawaban kandidat ambigu, terlalu umum, atau belum menjawab inti pertanyaan.
  - Maksimal disarankan **1–2 follow-up berturut-turut** pada satu topik agar seluruh sesi tetap seimbang mencakup beberapa kompetensi.
- **Pilih `is_follow_up: false`** (`parent_turn_id: null`) ketika:
  - Bukti pada kompetensi sebelumnya sudah cukup (`evaluation_status === "SUFFICIENT"`).
  - Follow-up untuk turn induk tersebut sudah dilakukan 1–2 kali.
  - Sisa pertanyaan (`max_questions - current_question_count`) tinggal sedikit dan perlu menutup aspek kompetensi penting lain (misalnya `collaboration`, `communication`, `ethics_safety`, atau `situational`).

### 6.3 Cara Menghindari Pertanyaan Berulang
- Lacak `question_text` dan kompetensi implisit dari seluruh `conversation_history`.
- Pastikan setiap pertanyaan baru menggali sudut pandang, skenario, atau aspek STAR yang **berbeda**.

### 6.4 Penyesuaian Tingkat Kesulitan
- `experience_level: "none"` atau `"beginner"` → arahkan `level: "entry"`, gali dari proyek kampus/sekolah, tugas, PKL/magang, atau organisasi. Jangan memaksa pertanyaan pengalaman manajerial tahunan.
- `experience_level: "intermediate"` → arahkan `level: "junior"` atau `"intermediate"`, fokus pada trade-off keputusan, kolaborasi lintas fungsi, dan metrik dampak.
- `experience_level: "advanced"` → arahkan `level: "intermediate"` atau `"senior"`, fokus pada arsitektur/strategi, skala, prioritas risiko, dan kepemimpinan.

### 6.5 Penanganan Jawaban Bermasalah
| Kondisi Jawaban Kandidat | Respons yang Diharapkan dari AI/ML |
| :--- | :--- |
| Sangat singkat ("Ya saya pernah", "Biasa saja") | Follow-up ramah meminta satu contoh konkret (situasi, peran, dan hasil). |
| Tidak relevan / keluar topik | Arahkan kembali dengan sopan dan jelas ke kompetensi yang sedang dinilai. |
| Tidak jelas / hasil STT agak rancu | Ajukan klarifikasi atas bagian yang ambigu tanpa menyalahkan kandidat. |
| Belum punya pengalaman kerja / tidak ada evidence | Alihkan ke pertanyaan `situational` (skenario hipotetis realistis sesuai `target_role`). |

### 6.6 Gaya Bahasa & Batasan Profesional
- Gunakan persona **Rina**: pewawancara HRD/user profesional yang tenang, ramah, objektif, dan tidak menggurui.
- Ikuti `locale` (`id-ID` = Bahasa Indonesia profesional-natural; `en-US` = English profesional).
- **Dilarang mengklaim** mengetahui pertanyaan internal/rahasia HRD perusahaan tertentu (`company_name`) apabila tidak ada sumber valid. Gunakan `company_name` dan `job_description` hanya sebagai konteks peran yang realistis.

### 6.7 Cara Mengakhiri Wawancara
- **BE adalah pemilik tunggal batas jumlah pertanyaan.** AI/ML tetap menerima `max_questions` dan `current_question_count` agar dapat mengatur pacing (misalnya di pertanyaan terakhir fokus pada penutup/refleksi atau kompetensi inti terakhir).
- Ketika `current_question_count >= max_questions`, BE **tidak memanggil** AI/ML lagi dan mengembalikan `{ completed: true, reason: "MAX_QUESTIONS_REACHED", turn: null }` kepada FE.
- AI/ML **tidak perlu** mengembalikan sinyal `end_session` khusus.

---

## 7. Error Code, Timeout, & Retry Policy

### 7.1 Timeout & Retry (BE → AI/ML)
- Default timeout BE: `AI_SERVICE_TIMEOUT_MS` (`30000` ms).
- Default retry BE untuk error transien (`429`, `502`, `503`, `504`, timeout, network error): `AI_SERVICE_MAX_RETRIES` (`2` kali) dengan linear backoff `AI_SERVICE_RETRY_BASE_DELAY_MS * (attempt + 1)`.
- Error non-transien (`400`, `401`, `403`, `422`, schema mismatch) **tidak** di-retry otomatis.

### 7.2 Mapping Error ke FE

| Kondisi di AI/ML | Kode Error BE ke FE | HTTP | Retryable |
| :--- | :--- | :--- | :--- |
| `AI_SERVICE_BASE_URL` / `AI_SERVICE_API_KEY` belum diisi | `AI_SERVICE_NOT_CONFIGURED` | `503` | `false` |
| Service tidak dapat dihubungi | `AI_SERVICE_UNREACHABLE` | `503` | `true` |
| Melewati batas timeout | `AI_SERVICE_TIMEOUT` | `504` | `true` |
| HTTP `4xx`/`5xx` dari FastAPI | `AI_SERVICE_HTTP_ERROR` | sesuai status | `true` untuk `429/502/503/504` |
| JSON rusak, shape salah, batch array, `is_follow_up: true` pada turn 1, atau `parent_turn_id` asing | `AI_SERVICE_INVALID_RESPONSE` | `502` | `false` |

### 7.3 Aturan Wajib Saat Error
- Jika AI/ML gagal, BE **tidak** menyimpan turn baru dan **tidak** membuat pertanyaan statis pengganti.
- Jawaban yang sudah tersimpan di database tetap aman dan utuh.
- FE menampilkan error dan tombol retry yang jelas.

---

## 8. Idempotency & Concurrency

- Setiap request dari FE ke `POST /api/v1/interview/sessions/:id/next-question` mengirim header `Idempotency-Key` unik per giliran.
- BE meneruskan `Idempotency-Key` ke AI/ML. Service AI/ML **sangat disarankan** meng-cache respons berdasarkan `(session_id, Idempotency-Key)` agar retry transien tidak menghasilkan teks berbeda atau biaya LLM ganda.
- BE juga melindungi pembuatan turn dengan:
  1. Cek `idempotency_records` (replay mengembalikan turn yang sama dengan HTTP `200`, `idempotent_replay: true`).
  2. In-process lock per `session_id` (request konkuren ditolak `409 QUESTION_GENERATION_IN_PROGRESS`).
  3. Transaksi PostgreSQL `SELECT ... FOR UPDATE` pada baris `interview_sessions` + re-check jumlah turn.
  4. Unique index `(session_id, turn_order)` pada tabel `interview_turns`.

---

## 9. Contoh Percakapan Adaptif (3 Pertanyaan)

1. **Turn 1 (`is_follow_up: false`, `parent_turn_id: null`)**
   - Rina: *"Halo, terima kasih sudah meluangkan waktu. Untuk posisi Backend Engineer, bisa ceritakan satu proyek API atau database yang paling kamu banggakan dan apa peran spesifikmu di sana?"*
   - Jawaban pengguna (singkat): *"Saya bikin API pendaftaran event kampus pakai PostgreSQL dan Node.js. Sempat error tapi akhirnya jalan."*
   - Evaluasi AI: `INSUFFICIENT_EVIDENCE` (kurang detail `ACTION` & `RESULT`).
2. **Turn 2 (`is_follow_up: true`, `parent_turn_id: <turn_1_id>`)**
   - Rina: *"Kamu menyebut API sempat error lalu akhirnya berjalan. Error seperti apa yang muncul saat itu, dan langkah apa yang kamu lakukan untuk menemukannya?"*
   - Jawaban pengguna (lengkap): menjelaskan log PostgreSQL, query tanpa index, penambahan composite index, dan turunnya latensi dari 2 detik ke 120ms.
   - Evaluasi AI: `SUFFICIENT`.
3. **Turn 3 (`is_follow_up: false`, `parent_turn_id: null`)** — pindah kompetensi karena `max_questions = 3` dan sisa 1 pertanyaan
   - Rina: *"Penanganan error tersebut sangat jelas. Sekarang, ceritakan pengalaman ketika kamu harus bekerja sama dengan rekan frontend atau anggota tim lain saat terjadi perubahan kebutuhan mendadak."*
   - Setelah Turn 3 dievaluasi, FE memanggil `next-question` -> BE mengembalikan `{ completed: true, reason: "MAX_QUESTIONS_REACHED", turn: null }` tanpa memanggil AI -> FE memanggil `POST /complete` -> halaman laporan.

---

## 10. Skenario Pengujian Integrasi yang Disarankan

1. **Pertanyaan pertama (`history: []`)**: memastikan `is_follow_up: false`, `parent_turn_id: null`, bahasa sesuai `locale`, relevan dengan `target_role` & `candidate_profile`.
2. **Follow-up untuk jawaban minim evidence**: `evaluation_status: "INSUFFICIENT_EVIDENCE"` menghasilkan `is_follow_up: true` dan `parent_turn_id` sama persis dengan `turn_id` terkait.
3. **Transisi kompetensi**: setelah `SUFFICIENT` atau 1–2 follow-up, AI beralih ke kompetensi lain dengan `is_follow_up: false`.
4. **Anti-pengulangan**: dengan 5 turn riwayat, pertanyaan ke-6 tidak mengulang topik/kalimat yang sudah ditanyakan.
5. **Penyesuaian level**: `experience_level: "none"` mendapat pertanyaan `entry` / `situational` yang realistis.
6. **Pacing `max_questions`**: saat `current_question_count = max_questions - 1`, pertanyaan tetap utuh, tunggal, dan menutup sesi dengan natural.
7. **Validasi schema ketat**: pastikan response tidak berisi field ekstra dan selalu objek tunggal `question` (bukan array `questions`).
8. **Idempotency**: dua request dengan `Idempotency-Key` sama menghasilkan respons identik.
9. **Keamanan & privasi**: log AI/ML tidak menyimpan raw transcript, job description, atau token Bearer.
