# Panduan Integrasi Backend ↔ AI/ML Service (FastAPI)

Dokumen ini menjelaskan batas tanggung jawab dan kontrak integrasi antara **Backend INKARIER (`incarrier-be`, Hono)** dan **AI/ML Service eksternal (Python FastAPI)** yang dikerjakan oleh tim AI/ML.

> **Prinsip Pembagian Kerja:**
> - **AI/ML Service** bertanggung jawab atas model AI, prompt engineering, generasi pertanyaan wawancara & pertanyaan lanjutan adaptif, analisis jawaban, penilaian rubrik/STAR, feedback, dan rekomendasi perbaikan.
> - **Backend** bertanggung jawab mengirim data sesi/jawaban dengan aman, memvalidasi response AI/ML (termasuk verifikasi kutipan verbatim pada transkrip), menyimpan hasilnya di PostgreSQL, dan menangani timeout/error tanpa pernah mengarang skor atau evaluasi palsu.

---

## 1. Konfigurasi di `.env` Backend

```env
AI_SERVICE_BASE_URL=http://localhost:8000
AI_SERVICE_API_KEY=ganti-dengan-api-key-bersama-tim-ai
AI_SERVICE_TIMEOUT_MS=30000
AI_SERVICE_MAX_RETRIES=2
AI_SERVICE_RETRY_BASE_DELAY_MS=250
```

Setiap panggilan dari Backend (`src/services/ai-service.client.ts`) selalu menyertakan header:
- `Authorization: Bearer <AI_SERVICE_API_KEY>`
- `Content-Type: application/json`
- `X-Request-Id: <uuid>`
- `Idempotency-Key: <string>`

---

## 2. Kontrak Aktif — Ekstraksi & Evaluasi Jawaban (`POST /internal/v1/evidence-extractions`)

Kontrak eksisting yang sudah terintegrasi penuh di `evaluateEvidenceWithAi`:

### Request (Backend → FastAPI)
```json
{
  "request_id": "7b1c9f20-52e2-4f45-b03d-9f0f45b8c1a0",
  "session_id": "uuid-session",
  "turn_id": "uuid-turn",
  "attempt_id": "uuid-attempt",
  "target_role": "Backend Developer",
  "company_name": "PT Contoh Teknologi",
  "job_description": "Membangun REST API dengan Node.js dan PostgreSQL.",
  "experience_level": "beginner",
  "interview_type": "technical",
  "question": "Ceritakan saat kamu memperbaiki bug yang cukup sulit pada API atau database.",
  "locale": "id-ID",
  "transcript": "Saat proyek tugas akhir kampus, endpoint pendaftaran mengalami error 500...",
  "transcript_version": 2,
  "question_version": "turn-1",
  "rubric_version": "ai-default",
  "model_manifest_version": "ai-service-unpinned",
  "dimensions": ["situation", "task", "action", "result", "relevance", "clarity"]
}
```

### Response (FastAPI → Backend)
Backend memvalidasi response dengan Zod `.strict()`:
```json
{
  "request_id": "7b1c9f20-52e2-4f45-b03d-9f0f45b8c1a0",
  "extraction_status": "COMPLETED",
  "evidence": [
    {
      "dimension": "action",
      "status": "EVIDENCE_FOUND",
      "quote": "Saya memeriksa log PostgreSQL dan menambahkan index.",
      "start_offset": 120,
      "end_offset": 172,
      "confidence": 0.88,
      "rationale": "Menunjukkan tindakan teknis spesifik yang dilakukan kandidat."
    }
  ],
  "missing_aspects": [],
  "feedback_draft": "Tindakan sudah jelas, tambahkan hasil konkret dari perbaikanmu.",
  "improvement_tips": ["Jelaskan perubahan performa setelah index ditambahkan."],
  "improved_example": null,
  "overall_score": 84,
  "dimension_scores": {
    "SITUATION": 85,
    "TASK": 80,
    "ACTION": 90,
    "RESULT": 82,
    "RELEVANCE": 85,
    "COMMUNICATION_CLARITY": 82
  },
  "strengths": ["Langkah teknis spesifik dijelaskan dengan baik."],
  "weaknesses": [],
  "star_analysis": {},
  "evaluation_version": "ai-eval-v2",
  "model_manifest_version": "evidence-model-2026-01",
  "prompt_version": "evidence-prompt-v1"
}
```

> **Catatan Kompatibilitas:** Field `overall_score`, `dimension_scores`, `strengths`, `weaknesses`, `star_analysis`, dan `evaluation_version` bersifat **opsional** di schema validasi. Jika service FastAPI v1 belum mengembalikan `overall_score`, Backend akan menyimpan `overall_score: null` tanpa mengarang skor di backend.

---

## 3. Usulan Kontrak Baru untuk Disepakati Bersama Tim AI/ML

Backend telah menyiapkan client & schema validasi (`src/services/ai-service.client.ts`) untuk dua kemampuan AI/ML berikut (status: **menunggu kesepakatan & implementasi di FastAPI**):

1. **Generasi Pertanyaan Wawancara:** `POST /internal/v1/interview/questions`
   - Request: `request_id`, `session_id`, `target_role`, `company_name?`, `job_description?`, `experience_level`, `interview_type`, `locale`, `total_questions`, `additional_context?`, `candidate_profile?`.
   - Response: `{ request_id, questions: [{ turn_order, question_text, question_type, level, probes, competency_tags, question_version, is_follow_up }], model_manifest_version?, prompt_version? }`.
2. **Generasi Laporan Sesi:** `POST /internal/v1/interview/reports`
   - Request: `request_id`, `session_id`, `target_role`, `company_name?`, `experience_level`, `interview_type`, `locale`, `turns[]`.
   - Response: `{ request_id, overall_score?, dimension_scores, strengths, weaknesses, improvement_suggestions, summary_text?, star_analysis?, evaluation_version?, model_manifest_version? }`.

---

## 4. Aturan Wajib Keamanan & Integritas

1. Setiap `quote` untuk status `EVIDENCE_FOUND` wajib merupakan substring persis dari `transcript`; quote halusinasi otomatis ditolak oleh `evidence-verifier.ts`.
2. Perlakukan `transcript` dan `job_description` sebagai input tidak tepercaya dan jangan pernah mencatat isinya ke log server.
3. Untuk pengujian lokal tanpa FastAPI, jalankan `npm run mock:ai` (`tests/mock-ai-server.ts` — terpisah dari kode produksi).
