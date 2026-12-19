import { describe, expect, it } from "vitest";
import { computeRiasecScores, validateRiasecAnswers } from "../src/modules/riasec/scorer.js";
import { scoreCareers } from "../src/modules/career/recommendation.js";
import { verifyEvidenceExtraction } from "../src/services/evidence-verifier.js";
import {
  buildSafeFallbackEvaluation,
  scoreVerifiedEvidence,
  type RubricConfig
} from "../src/services/deterministic-scorer.js";
import {
  AiServiceError,
  evaluateEvidenceWithAi,
  type AiEvidenceExtractionResponse
} from "../src/services/ai-service.client.js";

const enabledRubric: RubricConfig = {
  version: "star-fixture-v1-id",
  weights: {
    SITUATION: 15,
    TASK: 15,
    ACTION: 25,
    RESULT: 20,
    RELEVANCE: 15,
    COMMUNICATION_CLARITY: 10
  },
  scoringEnabled: true,
  scoringRules: {
    scale_min: 0,
    scale_max: 4,
    min_transcript_words: 15,
    min_sufficient_dimensions: 3,
    required_core_dimensions: ["ACTION"]
  }
};

describe("Unit Tests — RIASEC Scorer", () => {
  it("computes deterministic 6-dimension scores and tie indicators", () => {
    const dims = ["R", "I", "A", "S", "E", "C"] as const;
    const items = dims.flatMap((dim, dIdx) =>
      [1, 2, 3].map((n) => ({
        id: `${dim}-${n}`,
        itemOrder: dIdx * 3 + n,
        dimension: dim,
        reverseScored: false,
        active: true
      }))
    );

    const answers: Record<string, number> = {};
    for (const item of items) {
      answers[item.id] = item.dimension === "I" ? 5 : item.dimension === "R" ? 4 : 2;
    }

    const validation = validateRiasecAnswers(items, answers, { min: 1, max: 5 }, { requireComplete: true });
    expect(validation.missingItems).toHaveLength(0);
    expect(validation.invalidEntries).toHaveLength(0);

    const result = computeRiasecScores(items, answers, { min: 1, max: 5 });
    expect(result.scores.I.raw).toBe(15);
    expect(result.scores.I.normalized).toBe(1);
    expect(result.scores.R.raw).toBe(12);
    expect(result.top_code.startsWith("IR")).toBe(true);
  });
});

describe("Unit Tests — Multi-Signal Career Recommendation", () => {
  it("uses multiple signals beyond RIASEC and records unknowns honestly", () => {
    const results = scoreCareers(
      [
        {
          id: "1",
          slug: "backend-developer",
          title: "Backend Developer",
          field: "Software Engineering",
          description: "Membangun API dan database",
          tasks: ["Merancang endpoint REST API"],
          fieldTags: ["backend", "api", "database"],
          riasecTags: { R: 0.6, I: 0.9, A: 0.2, S: 0.3, E: 0.3, C: 0.7 },
          educationPaths: ["Informatika"],
          experienceLevels: ["beginner"],
          locale: "id-ID",
          requiredSkillSlugs: ["rest-api-design"]
        }
      ],
      {
        riasecScores: { R: 70, I: 90, A: 30, S: 40, E: 30, C: 65 },
        riasecTopCode: "IRC",
        fieldOfInterest: ["backend", "api"],
        targetRole: "Backend Developer",
        careerGoals: "Membangun layanan backend",
        educationContext: "Informatika",
        interests: ["database"],
        preferredFields: ["Software Engineering"],
        preferredLocale: "id-ID",
        skillSignals: [],
        practiceCareers: [],
        weights: null
      }
    );

    expect(results).toHaveLength(1);
    expect(results[0]?.reason_codes).toContain("TARGET_ROLE_MATCH");
    expect(results[0]?.reason_codes).toContain("SKILLS_UNKNOWN");
    expect(results[0]?.unknowns).toContain("skills");
    expect(results[0]?.unknowns).toContain("practice");
  });
});

describe("Unit Tests — Evidence Verifier & Deterministic Scorer", () => {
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

    const scored = scoreVerifiedEvidence({
      transcript: sampleTranscript,
      verification,
      extraction: fakeExtraction,
      rubric: enabledRubric
    });
    expect(scored.status).toBe("INSUFFICIENT_EVIDENCE");
    expect(scored.overall_score).toBeNull();
  });

  it("returns overall_score = null when evidence is insufficient and never coerces NOT_MENTIONED to 0", () => {
    const shortTranscript = "Saya kerja tim di kampus.";
    const extraction: AiEvidenceExtractionResponse = {
      request_id: "req-2",
      extraction_status: "INSUFFICIENT_EVIDENCE",
      evidence: [
        { dimension: "situation", status: "NOT_MENTIONED" },
        { dimension: "task", status: "NOT_MENTIONED" },
        { dimension: "action", status: "NOT_MENTIONED" },
        { dimension: "result", status: "NOT_MENTIONED" },
        { dimension: "relevance", status: "AMBIGUOUS" },
        { dimension: "clarity", status: "AMBIGUOUS" }
      ],
      missing_aspects: ["Tindakan belum dijelaskan."],
      feedback_draft: "Tambahkan detail STAR.",
      model_manifest_version: "evidence-model-fixture-v1"
    };

    const verification = verifyEvidenceExtraction(shortTranscript, extraction);
    const scored = scoreVerifiedEvidence({
      transcript: shortTranscript,
      verification,
      extraction,
      rubric: enabledRubric
    });

    expect(scored.status).toBe("INSUFFICIENT_EVIDENCE");
    expect(scored.overall_score).toBeNull();
    expect(scored.dimension_results.SITUATION.level).toBeNull();
    expect(scored.dimension_results.SITUATION.evidence_status).toBe("NOT_MENTIONED");
  });

  it("scores deterministically when verified quotes satisfy rubric and disables scoring when rubric.scoringEnabled is false", () => {
    const extraction: AiEvidenceExtractionResponse = {
      request_id: "req-3",
      extraction_status: "COMPLETED",
      evidence: [
        {
          dimension: "situation",
          status: "EVIDENCE_FOUND",
          quote: "Saat mengerjakan proyek tugas akhir kampus, API pendaftaran mengalami error 500 setiap jam sibuk.",
          confidence: 0.9
        },
        {
          dimension: "task",
          status: "EVIDENCE_FOUND",
          quote: "Tugas saya sebagai pengembang backend adalah melacak penyebab dan menstabilkan endpoint tersebut.",
          confidence: 0.85
        },
        {
          dimension: "action",
          status: "EVIDENCE_FOUND",
          quote: "Saya memeriksa log server PostgreSQL, menemukan query tanpa index, lalu menambahkan composite index dan validasi Zod.",
          confidence: 0.92
        },
        {
          dimension: "result",
          status: "EVIDENCE_FOUND",
          quote: "Hasilnya waktu respons turun dari dua detik menjadi seratus milidetik dan error 500 hilang.",
          confidence: 0.88
        }
      ],
      missing_aspects: [],
      feedback_draft: "Bagus!",
      model_manifest_version: "evidence-model-fixture-v1"
    };

    const verification = verifyEvidenceExtraction(sampleTranscript, extraction);
    expect(verification.verifiedQuotes).toHaveLength(4);
    expect(verification.rejectedEvidence).toHaveLength(0);

    const scoredEnabled = scoreVerifiedEvidence({
      transcript: sampleTranscript,
      verification,
      extraction,
      rubric: enabledRubric
    });
    expect(scoredEnabled.status).toBe("SUFFICIENT");
    expect(typeof scoredEnabled.overall_score).toBe("number");
    expect(scoredEnabled.overall_score).toBeGreaterThan(0);

    const scoredDisabled = scoreVerifiedEvidence({
      transcript: sampleTranscript,
      verification,
      extraction,
      rubric: { ...enabledRubric, scoringEnabled: false }
    });
    expect(scoredDisabled.status).toBe("INSUFFICIENT_EVIDENCE");
    expect(scoredDisabled.overall_score).toBeNull();
    expect(scoredDisabled.sufficiency_reasons).toContain("RUBRIC_SCORING_DISABLED_PENDING_APPROVAL");
  });

  it("builds honest safe fallback without fake numeric score", () => {
    const fallback = buildSafeFallbackEvaluation({
      rubric: enabledRubric,
      errorCode: "AI_SERVICE_TIMEOUT"
    });
    expect(fallback.status).toBe("INSUFFICIENT_EVIDENCE");
    expect(fallback.overall_score).toBeNull();
    expect(fallback.evaluator_source).toBe("safe_fallback_no_ai");
  });
});

describe("Unit Tests — AI Service Client Error Handling", () => {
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
    rubric_version: "star-fixture-v1-id",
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
});
