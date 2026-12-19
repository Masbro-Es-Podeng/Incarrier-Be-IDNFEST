# Panduan Integrasi Backend ↔ AI/ML Service (FastAPI)

Dokumen ini menjelaskan kontrak integrasi antara **Backend INKARIER (`incarrier-be`, Hono)** dan **AI/ML Service eksternal (Python FastAPI)** yang dikerjakan oleh anggota tim AI/ML.

> **Penting:** Backend **tidak** membangun atau melatih model AI/ML. Backend hanya mengirimkan transkrip yang sudah direview pengguna ke FastAPI, lalu Backend sendiri yang memverifikasi kutipan (*evidence verifier*) dan menghitung skor final secara deterministik (*deterministic scorer*).

---

## 1. Endpoint yang Harus Disediakan Tim AI/ML

- **Method & Path:** `POST /internal/v1/evidence-extractions`
- **Auth Header:** `Authorization: Bearer <AI_SERVICE_API_KEY>`
- **Header Tambahan dari Backend:**
  - `Content-Type: application/json`
  - `X-Request-Id: <uuid>` (untuk tracing)
  - `Idempotency-Key: <string>` (untuk mencegah pemrosesan ganda)

## 2. Konfigurasi di `.env` Backend

```env
AI_SERVICE_BASE_URL=http://localhost:8000
AI_SERVICE_API_KEY=ganti-dengan-api-key-bersama-tim-ai
AI_SERVICE_TIMEOUT_MS=30000
AI_SERVICE_MAX_RETRIES=2
AI_SERVICE_RETRY_BASE_DELAY_MS=250
```

## 3. Format Request (Backend → FastAPI)

```json
{
  "request_id": "7b1c9f20-52e2-4f45-b03d-9f0f45b8c1a0",
  "session_id": "uuid-session",
  "turn_id": "uuid-turn",
  "attempt_id": "uuid-attempt",
  "target_role": "Backend Developer",
  "question": "Ceritakan saat kamu memperbaiki bug yang cukup sulit pada API atau database.",
  "locale": "id-ID",
  "transcript": "Saat proyek tugas akhir kampus, endpoint pendaftaran mengalami error 500...",
  "transcript_version": 2,
  "question_version": "Q-BE-001-v1",
  "rubric_version": "star-fixture-v1-id",
  "model_manifest_version": "evidence-model-fixture-v1",
  "dimensions": ["situation", "task", "action", "result", "relevance", "clarity"]
}
```

## 4. Format Response yang Diharapkan (FastAPI → Backend)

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
  "missing_aspects": ["Dampak akhir belum dijelaskan secara spesifik."],
  "feedback_draft": "Tindakan sudah jelas, tambahkan hasil konkret dari perbaikanmu.",
  "improvement_tips": ["Jelaskan perubahan performa setelah index ditambahkan."],
  "improved_example": null,
  "model_manifest_version": "evidence-model-2026-01",
  "prompt_version": "evidence-prompt-v1"
}
```

### Aturan Wajib untuk Tim AI/ML
1. **Jangan menentukan `overall_score` final dan jangan menambah field di luar schema.** Backend memvalidasi response dengan Zod `.strict()` (lihat spesifikasi mesin [`ai-service.openapi.yaml`](./ai-service.openapi.yaml)), sehingga field tambahan apa pun akan ditolak sebagai `AI_SERVICE_INVALID_RESPONSE`.
2. **Setiap `quote` untuk status `EVIDENCE_FOUND` wajib merupakan substring persis** dari `transcript` yang dikirim. Backend akan menolak otomatis setiap quote yang tidak ditemukan di transkrip.
3. **Nilai `status` per dimensi hanya boleh:** `EVIDENCE_FOUND`, `NOT_MENTIONED`, `AMBIGUOUS`, `NOT_APPLICABLE`.
4. **Nilai `extraction_status` hanya boleh:** `COMPLETED`, `INSUFFICIENT_EVIDENCE`, `PARTIAL`.
5. **Perlakukan `transcript` sebagai input tidak tepercaya** (waspada *prompt injection*). Jangan pernah mencatat isi `transcript` ke log server.

## 5. Cara Menguji Tanpa Menunggu Service FastAPI Selesai

Untuk pengujian lokal/otomatis saja, tersedia **Mock AI Server terpisah** di `tests/mock-ai-server.ts` (bukan bagian dari kode produksi):

```powershell
npm run mock:ai
```

Mock server berjalan di `http://localhost:8000` dan menerima API key dari `AI_SERVICE_API_KEY` (default `test-ai-key`).
