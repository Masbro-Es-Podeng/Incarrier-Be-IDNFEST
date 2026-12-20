import { describe, expect, it } from "vitest";
import { verifyEvidenceExtraction } from "../src/services/evidence-verifier.js";
import {
  AiServiceError,
  evaluateEvidenceWithAi,
  generateNextQuestionWithAi,
  generateQuestionsWithAi,
  generateSessionReportWithAi,
  type AiEvidenceExtractionResponse
} from "../src/services/ai-service.client.js";
import { roundTo } from "../src/lib/math.js";
import { createMockAiServer } from "./mock-ai-server.js";
import { seedFixtureData } from "../src/db/seed/seed-fixture.js";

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

  it("validates adaptive next-question request and strict single-question response", async () => {
    let capturedBody: Record<string, unknown> = {};
    const adaptiveFetch = (async (_url: URL | string, init?: RequestInit) => {
      capturedBody = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
      return new Response(
        JSON.stringify({
          request_id: "rnq-1",
          question: {
            question_text: "Apa dampak terukur dari optimasi query yang kamu lakukan?",
            question_type: "experience",
            level: "junior",
            competency_tags: ["problem_solving", "result"],
            probes: ["Seberapa cepat latensinya berubah?"],
            is_follow_up: true,
            parent_turn_id: "11111111-1111-4111-8111-111111111111",
            question_version: "adaptive-q-v1"
          },
          prompt_version: "adaptive-prompt-v1",
          model_manifest_version: "adaptive-model-v1"
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }) as unknown as typeof fetch;

    const res = await generateNextQuestionWithAi(
      {
        request_id: "rnq-1",
        session_id: "22222222-2222-4222-8222-222222222222",
        locale: "id-ID",
        max_questions: 5,
        current_question_count: 1,
        interview_context: {
          target_role: "Backend Engineer",
          company_name: "PT Maju",
          job_description: "Membangun API dengan TypeScript.",
          experience_level: "beginner",
          interview_type: "technical",
          additional_context: null
        },
        candidate_profile: {
          education_context: "S1 Informatika",
          major: "Informatika",
          work_experience: null,
          organization_experience: null,
          project_experience: "REST API kampus",
          highlighted_skills: ["TypeScript", "PostgreSQL"]
        },
        conversation_history: [
          {
            turn_id: "11111111-1111-4111-8111-111111111111",
            turn_order: 1,
            question_text: "Ceritakan proyek backend terbaikmu.",
            question_type: "experience",
            is_follow_up: false,
            parent_turn_id: null,
            transcript: "Saya mengoptimasi query PostgreSQL di API pendaftaran.",
            evaluation_status: "INSUFFICIENT_EVIDENCE",
            evaluation_summary: "Hasil terukur belum dijelaskan.",
            overall_score: null,
            missing_aspects: ["Hasil terukur belum disebutkan."],
            relevant_evidence: [
              {
                dimension: "ACTION",
                quote: "Saya mengoptimasi query PostgreSQL di API pendaftaran.",
                rationale: "Aksi teknis disebutkan."
              }
            ]
          }
        ]
      },
      { requestId: "rnq-1", idempotencyKey: "knq-1" },
      { baseUrl: "http://localhost:8000", apiKey: "secret", fetchImpl: adaptiveFetch }
    );

    expect(res.question.is_follow_up).toBe(true);
    expect(res.question.parent_turn_id).toBe("11111111-1111-4111-8111-111111111111");
    expect(capturedBody.max_questions).toBe(5);
    expect(capturedBody.current_question_count).toBe(1);
    expect(JSON.stringify(capturedBody)).not.toContain("email");
    expect(JSON.stringify(capturedBody)).not.toContain("password");

    const invalidBatchFetch = (async () =>
      new Response(
        JSON.stringify({
          request_id: "rnq-2",
          questions: [{ question_text: "Batch tidak valid" }]
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )) as unknown as typeof fetch;

    await expect(
      generateNextQuestionWithAi(
        {
          request_id: "rnq-2",
          session_id: "22222222-2222-4222-8222-222222222222",
          locale: "id-ID",
          max_questions: 5,
          current_question_count: 0,
          interview_context: {
            target_role: "Backend Engineer",
            company_name: null,
            job_description: null,
            experience_level: "beginner",
            interview_type: "general",
            additional_context: null
          },
          candidate_profile: {
            education_context: null,
            major: null,
            work_experience: null,
            organization_experience: null,
            project_experience: null,
            highlighted_skills: []
          },
          conversation_history: []
        },
        { requestId: "rnq-2", idempotencyKey: "knq-2" },
        { baseUrl: "http://localhost:8000", apiKey: "secret", maxRetries: 0, fetchImpl: invalidBatchFetch }
      )
    ).rejects.toMatchObject({ code: "AI_SERVICE_INVALID_RESPONSE", retryable: false });
  });

  it("throws AI_SERVICE_NOT_CONFIGURED when base URL or API key is missing", async () => {
    const prevUrl = process.env.AI_SERVICE_BASE_URL;
    const prevKey = process.env.AI_SERVICE_API_KEY;
    try {
      delete process.env.AI_SERVICE_BASE_URL;
      delete process.env.AI_SERVICE_API_KEY;

      await expect(
        evaluateEvidenceWithAi(
          { ...validRequest, dimensions: [...validRequest.dimensions] },
          { requestId: "r-nc-1", idempotencyKey: "k-nc-1" }
        )
      ).rejects.toMatchObject({ code: "AI_SERVICE_NOT_CONFIGURED", retryable: false });

      await expect(
        evaluateEvidenceWithAi(
          { ...validRequest, dimensions: [...validRequest.dimensions] },
          { requestId: "r-nc-2", idempotencyKey: "k-nc-2" },
          { baseUrl: "", apiKey: "secret" }
        )
      ).rejects.toMatchObject({ code: "AI_SERVICE_NOT_CONFIGURED", retryable: false });

      await expect(
        evaluateEvidenceWithAi(
          { ...validRequest, dimensions: [...validRequest.dimensions] },
          { requestId: "r-nc-3", idempotencyKey: "k-nc-3" },
          { baseUrl: "http://127.0.0.1:9999", apiKey: "" }
        )
      ).rejects.toMatchObject({ code: "AI_SERVICE_NOT_CONFIGURED", retryable: false });
    } finally {
      if (prevUrl !== undefined) process.env.AI_SERVICE_BASE_URL = prevUrl;
      if (prevKey !== undefined) process.env.AI_SERVICE_API_KEY = prevKey;
    }
  });

  it("maps network failure to AI_SERVICE_UNREACHABLE", async () => {
    const failFetch = (async () => {
      throw new TypeError("fetch failed");
    }) as unknown as typeof fetch;

    await expect(
      evaluateEvidenceWithAi(
        { ...validRequest, dimensions: [...validRequest.dimensions] },
        { requestId: "r-unreach", idempotencyKey: "k-unreach" },
        {
          baseUrl: "http://127.0.0.1:9999",
          apiKey: "secret",
          maxRetries: 0,
          fetchImpl: failFetch
        }
      )
    ).rejects.toMatchObject({ code: "AI_SERVICE_UNREACHABLE", retryable: true });
  });
});

describe("Unit Tests — Mock AI & Fixture Isolation Guards", () => {
  it("refuses to create Mock AI server in production", () => {
    const prevEnv = process.env.NODE_ENV;
    try {
      process.env.NODE_ENV = "production";
      expect(() => createMockAiServer()).toThrow(/forbidden in production/i);
    } finally {
      process.env.NODE_ENV = prevEnv;
    }
  });

  it("refuses to run fixture seeder in production or unflagged development", async () => {
    const prevEnv = process.env.NODE_ENV;
    const prevAllow = process.env.ALLOW_DEV_FIXTURE_SEED;
    try {
      process.env.NODE_ENV = "production";
      delete process.env.ALLOW_DEV_FIXTURE_SEED;
      await expect(seedFixtureData()).rejects.toThrow(/production/i);

      process.env.NODE_ENV = "development";
      delete process.env.ALLOW_DEV_FIXTURE_SEED;
      await expect(seedFixtureData()).rejects.toThrow(/ALLOW_DEV_FIXTURE_SEED/i);
    } finally {
      process.env.NODE_ENV = prevEnv;
      if (prevAllow !== undefined) process.env.ALLOW_DEV_FIXTURE_SEED = prevAllow;
      else delete process.env.ALLOW_DEV_FIXTURE_SEED;
    }
  });
});
