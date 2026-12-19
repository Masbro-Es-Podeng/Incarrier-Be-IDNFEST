# Backend ↔ AI/ML Service API Contract (Active — Blueprint v3.1)

Dokumen ini **menggantikan** kontrak lama `POST /internal/v1/evaluations` agar 100% selaras dengan implementasi backend aktif di [`src/services/ai-service.client.ts`](../src/services/ai-service.client.ts) dan spesifikasi mesin [`ai-service.openapi.yaml`](./ai-service.openapi.yaml).

Panduan integrasi lengkap berbahasa Indonesia tersedia di [`AI_ML_INTEGRATION.md`](./AI_ML_INTEGRATION.md).

## Endpoint Aktif

- **Method & Path:** `POST /internal/v1/evidence-extractions`
- **Content-Type:** `application/json`
- **Authentication:** `Authorization: Bearer <AI_SERVICE_API_KEY>`
- **Required Headers dari Backend:**
  - `X-Request-Id`: correlation ID unik per permintaan.
  - `Idempotency-Key`: kunci stabil untuk mencegah ekstraksi ganda pada attempt yang sama.
- **Success:** `200 OK`
- **Timeout & Retry:** default timeout `30000 ms` (`AI_SERVICE_TIMEOUT_MS`), bounded retry `2` kali (`AI_SERVICE_MAX_RETRIES`) untuk HTTP `429`, `502`, `503`, `504`, timeout, atau network unreachable.

## Aturan Strict Validation (Wajib Diperhatikan Tim AI/ML)

Backend memvalidasi response dengan **Zod `.strict()`**:
1. **Jangan menambahkan field di luar schema** (misalnya jangan mengirim `overall_score`, `scores`, atau debug metadata tambahan), karena backend akan menolaknya sebagai `AI_SERVICE_INVALID_RESPONSE`.
2. **Jangan menentukan skor final.** Backend memverifikasi setiap kutipan (`evidence-verifier.ts`) dan menghitung skor secara deterministik (`deterministic-scorer.ts`).
3. **Quote verbatim:** setiap `quote` pada item dengan `status: "EVIDENCE_FOUND"` wajib merupakan substring persis dari `transcript`.
4. **Prompt injection & privasi:** perlakukan `transcript` sebagai data tidak tepercaya; jangan mencatat isi transkrip atau API key ke log.

## Request Body Example

```json
{
  "request_id": "7b1c9f20-52e2-4f45-b03d-9f0f45b8c1a0",
  "session_id": "uuid-session",
  "turn_id": "uuid-turn",
  "attempt_id": "uuid-attempt",
  "target_role": "Backend Developer",
  "question": "Ceritakan saat kamu memperbaiki bug yang cukup sulit pada API atau database.",
  "locale": "id-ID",
  "transcript": "Saat proyek tugas akhir kampus, endpoint pendaftaran mengalami error 500. Saya memeriksa log PostgreSQL dan menambahkan index sehingga waktu respons turun.",
  "transcript_version": 2,
  "question_version": "Q-BE-001-v1",
  "rubric_version": "star-v1-id",
  "model_manifest_version": "evidence-model-2026-01",
  "dimensions": ["situation", "task", "action", "result", "relevance", "clarity"]
}
```

## Response Body Example (`200 OK`)

```json
{
  "request_id": "7b1c9f20-52e2-4f45-b03d-9f0f45b8c1a0",
  "extraction_status": "COMPLETED",
  "evidence": [
    {
      "dimension": "action",
      "status": "EVIDENCE_FOUND",
      "quote": "Saya memeriksa log PostgreSQL dan menambahkan index",
      "start_offset": 72,
      "end_offset": 122,
      "confidence": 0.88,
      "rationale": "Menunjukkan langkah teknis spesifik kandidat."
    }
  ],
  "missing_aspects": ["Angka penurunan waktu respons belum disebutkan."],
  "feedback_draft": "Langkah teknis sudah jelas; tambahkan dampak terukur bila tersedia.",
  "improvement_tips": ["Sertakan metrik sebelum dan sesudah optimasi."],
  "improved_example": null,
  "model_manifest_version": "evidence-model-2026-01",
  "prompt_version": "evidence-prompt-v1"
}
```

## Riwayat Perubahan Kontrak
- **v2.0 (aktif):** Disatukan ke `POST /internal/v1/evidence-extractions` (Blueprint v3.1). Kontrak lama `POST /internal/v1/evaluations` (`src/clients/ai-service.client.ts`, `src/schemas/ai-evaluation.ts`) telah dihapus untuk mencegah mismatch integrasi.
