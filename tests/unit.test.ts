import { describe, expect, it } from "vitest";
import { verifyEvidenceExtraction } from "../src/services/evidence-verifier.js";
import {
  AiServiceError,
  evaluateEvidenceWithAi,
  generateQuestionsWithAi,
  generateSessionReportWithAi,
  type AiEvidenceExtractionResponse
} from "../src/services/ai-service.client.js";
import { roundTo } from "../src/lib/math.js";

describe("Unit Tests — Math Utility", () => {
  it("rounds numbers accurately", () => {
    expect(roundTo(82.3456, 2)).toBe(82.35);
    expect(roundTo(10, 2)).toBe(10);
  });
});

describe("Unit Tests — Evidence Verifier", () => {
  const sampleTranscript =
    "Saat mengerjakan proyek tugas akhir kampus, API pendaftaran mengalami error 500 setiap jam sibuk. " +
    "Tugas saya sebagai pengembang backend adalah melacak penyebab dan menstabilkan endpoint tersebut. " +
    "Saya memeriksa log server PostgreSQL, menemukan query tanpa index, lalu menambahkan composite index dan validasi Zod. " +
    "Hasilnya waktu respons turun dari dua detik menjadi seratus milidetik dan error 500 hilang.";

  it("rejects fabricated AI quotes that do not exist in the transcript", () => {
    const fakeExtraction: AiEvidenceExtractionResponse = {
      request_id: "req-1",
      extraction_status: "COMPLETED",
      evidence: [
        {
          dimension: "situation",
          status: "EVIDENCE_FOUND",
          quote: "Saya pernah memimpin tim 50 orang di Silicon Valley.",
          start_offset: 0,
          end_offset: 52,
          confidence: 0.99,
          rationale: "Fabricated"
        },
        {
          dimension: "action",
          status: "EVIDENCE_FOUND",
          quote: "Saya membuat algoritma kuantum baru.",
          start_offset: 0,
          end_offset: 36,
          confidence: 0.95,
          rationale: "Fabricated"
        }
      ],
      missing_aspects: [],
      feedback_draft: "Test",
      model_manifest_version: "evidence-model-fixture-v1"
    };

    const verification = verifyEvidenceExtraction(sampleTranscript, fakeExtraction);
    expect(verification.verifiedQuotes).toHaveLength(0);
    expect(verification.rejectedEvidence).toHaveLength(2);
    expect(verification.byDimension.SITUATION.status).toBe("AMBIGUOUS");
    expect(verification.byDimension.ACTION.status).toBe("AMBIGUOUS");
  });

  it("verifies verbatim quotes from AI response cleanly", () => {
    const extraction: AiEvidenceExtractionResponse = {
      request_id: "req-3",
      extraction_status: "COMPLETED",
      evidence: [
        {
          dimension: "situation",
          status: "EVIDENCE_FOUND",
          quote:
            "Saat mengerjakan proyek tugas akhir kampus, API pendaftaran mengalami error 500 setiap jam sibuk.",
          confidence: 0.9
        },
        {
          dimension: "action",
          status: "EVIDENCE_FOUND",
          quote:
            "Saya memeriksa log server PostgreSQL, menemukan query tanpa index, lalu menambahkan composite index dan validasi Zod.",
          confidence: 0.92
        }
      ],
      missing_aspects: [],
      feedback_draft: "Bagus!",
      overall_score: 85,
      model_manifest_version: "evidence-model-fixture-v1"
    };

    const verification = verifyEvidenceExtraction(sampleTranscript, extraction);
    expect(verification.verifiedQuotes).toHaveLength(2);
    expect(verification.rejectedEvidence).toHaveLength(0);
    expect(verification.byDimension.SITUATION.status).toBe("EVIDENCE_FOUND");
    expect(verification.byDimension.ACTION.status).toBe("EVIDENCE_FOUND");
  });
});

describe("Unit Tests — AI Service Client", () => {
  const validRequest = {
    request_id: "req-ai-1",
    session_id: "sess-1",
    turn_id: "turn-1",
    attempt_id: "att-1",
    target_role: "Backend Developer",
    question: "Ceritakan pengalaman memperbaiki bug.",
    locale: "id-ID",
    transcript: "Saya memperbaiki bug di proyek kampus dengan memeriksa log server.",
    transcript_version: 1,
    question_version: "Q-BE-001-v1",
    rubric_version: "ai-default",
    model_manifest_version: "evidence-model-fixture-v1",
    dimensions: ["situation", "task", "action", "result", "relevance", "clarity"] as const
  };

  it("maps timeout to AI_SERVICE_TIMEOUT", async () => {
    const timeoutFetch = (async () => {
      const err = new Error("Aborted");
      err.name = "TimeoutError";
      throw err;
    }) as unknown as typeof fetch;

    await expect(
      evaluateEvidenceWithAi(
        { ...validRequest, dimensions: [...validRequest.dimensions] },
        { requestId: "r1", idempotencyKey: "k1" },
        {
          baseUrl: "http://localhost:8000",
          apiKey: "secret",
          maxRetries: 0,
          fetchImpl: timeoutFetch
        }
      )
    ).rejects.toMatchObject({ code: "AI_SERVICE_TIMEOUT", retryable: true });
  });

  it("rejects invalid AI response schema with AI_SERVICE_INVALID_RESPONSE", async () => {
    const invalidFetch = (async () =>
      new Response(JSON.stringify({ invalid: "shape" }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      })) as unknown as typeof fetch;

    await expect(
      evaluateEvidenceWithAi(
        { ...validRequest, dimensions: [...validRequest.dimensions] },
        { requestId: "r2", idempotencyKey: "k2" },
        {
          baseUrl: "http://localhost:8000",
          apiKey: "secret",
          maxRetries: 0,
          fetchImpl: invalidFetch
        }
      )
    ).rejects.toBeInstanceOf(AiServiceError);
  });

  it("supports question generation and session report contracts", async () => {
    const questionFetch = (async () =>
      new Response(
        JSON.stringify({
          request_id: "rq-1",
          questions: [
            {
              turn_order: 1,
              question_text: "Ceritakan proyek backend terbaikmu.",
              question_type: "experience",
              level: "entry",
              probes: [],
              competency_tags: ["backend"],
              is_follow_up: false
            }
          ]
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )) as unknown as typeof fetch;

    const qRes = await generateQuestionsWithAi(
      {
        request_id: "rq-1",
        session_id: "sess-1",
        target_role: "Backend Developer",
        experience_level: "beginner",
        interview_type: "technical",
        locale: "id-ID",
        total_questions: 1
      },
      { requestId: "rq-1", idempotencyKey: "kq-1" },
      { baseUrl: "http://localhost:8000", apiKey: "secret", fetchImpl: questionFetch }
    );
    expect(qRes.questions).toHaveLength(1);

    const reportFetch = (async () =>
      new Response(
        JSON.stringify({
          request_id: "rr-1",
          overall_score: 88,
          dimension_scores: { ACTION: 90 },
          strengths: ["Jelas"],
          weaknesses: [],
          improvement_suggestions: []
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )) as unknown as typeof fetch;

    const rRes = await generateSessionReportWithAi(
      {
        request_id: "rr-1",
        session_id: "sess-1",
        target_role: "Backend Developer",
        experience_level: "beginner",
        interview_type: "technical",
        locale: "id-ID",
        turns: []
      },
      { requestId: "rr-1", idempotencyKey: "kr-1" },
      { baseUrl: "http://localhost:8000", apiKey: "secret", fetchImpl: reportFetch }
    );
    expect(rRes.overall_score).toBe(88);
  });
});
