import { Hono } from "hono";
import { describe, expect, it, vi } from "vitest";
import app from "../src/app.js";
import { auth, authSecurityConfig } from "../src/config/auth.js";
import { validateEnv } from "../src/config/env.js";
import { isAppError } from "../src/lib/errors.js";
import { roundTo } from "../src/lib/math.js";
import { requireAuth } from "../src/middleware/auth.js";
import { requireOnboardingComplete } from "../src/middleware/guards.js";
import * as routingState from "../src/services/routing-state.js";
import { createSessionSchema } from "../src/modules/interview/schemas.js";
import { buildAiValidatedEvaluationRecord } from "../src/modules/interview/service.js";
import {
  evaluateScoreCompatibility,
  evaluateTrackingCompatibility
} from "../src/modules/progress/routes.js";
import {
  generateLearningPathSchema,
  submitModuleAttemptSchema
} from "../src/modules/learning/schemas.js";
import {
  extractRecurringMistakes,
  sanitizeGradeResultForClient,
  sanitizeTestItemForClient
} from "../src/modules/learning/service.js";
import {
  AiServiceError,
  analyzeTrackingWithAi,
  evaluateEvidenceWithAi,
  generateLearningPathWithAi,
  generateNextQuestionWithAi,
  generateSessionReportWithAi,
  gradeLearningPathTestWithAi,
  mapBeExperienceLevelToAi,
  mapBeLocaleToAiLanguage,
  requestCoachingInstructorWithAi,
  requestCoachingReviewWithAi,
  requestCoachingSummaryWithAi,
  type AiEvidenceExtractionResponse
} from "../src/services/ai-service.client.js";
import { verifyEvidenceExtraction } from "../src/services/evidence-verifier.js";
import {
  buildRateLimitKey,
  MemoryRateLimitStore,
  rateLimit,
  RedisRateLimitStore
} from "../src/middleware/rate-limit.js";
import { requestIdMiddleware } from "../src/middleware/request-id.js";
import type { AppEnv } from "../src/types/app.js";
import { createMockAiServer } from "./mock-ai-server.js";
import { createMockRedisServer } from "./mock-redis-server.js";

describe("Unit Tests — Math Utility", () => {
  it("rounds numbers accurately", () => {
    expect(roundTo(82.3456, 2)).toBe(82.35);
    expect(roundTo(10, 2)).toBe(10);
  });
});

describe("Unit Tests — T-01 requireAuth Error Semantics (401 vs 503)", () => {
  function buildTestApp() {
    const testApp = new Hono<AppEnv>();
    testApp.use("*", async (c, next) => {
      c.set("requestId", "req-test-auth");
      await next();
    });
    testApp.use("/protected", requireAuth);
    testApp.get("/protected", (c) => c.json({ user: c.get("authUser") }));
    testApp.onError((err, c) => {
      if (isAppError(err)) {
        return c.json(
          { error: { code: err.code, message: err.message, retryable: err.retryable } },
          err.status as 401
        );
      }
      return c.json({ error: { code: "INTERNAL_SERVER_ERROR" } }, 500);
    });
    return testApp;
  }

  it("returns 401 UNAUTHORIZED when getSession resolves to null", async () => {
    const spy = vi.spyOn(auth.api, "getSession").mockResolvedValueOnce(null);
    try {
      const res = await buildTestApp().request("/protected");
      expect(res.status).toBe(401);
      const body = (await res.json()) as { error: { code: string } };
      expect(body.error.code).toBe("UNAUTHORIZED");
    } finally {
      spy.mockRestore();
    }
  });

  it("returns 503 AUTH_DEPENDENCY_UNAVAILABLE when getSession throws a DB/dependency error", async () => {
    const spy = vi
      .spyOn(auth.api, "getSession")
      .mockRejectedValueOnce(new Error("ECONNREFUSED database unreachable"));
    try {
      const res = await buildTestApp().request("/protected");
      expect(res.status).toBe(503);
      const body = (await res.json()) as { error: { code: string; retryable: boolean } };
      expect(body.error.code).toBe("AUTH_DEPENDENCY_UNAVAILABLE");
      expect(body.error.retryable).toBe(true);
    } finally {
      spy.mockRestore();
    }
  });
});

describe("Unit Tests — T-02 Production Fail-Closed Environment Validation", () => {
  const baseProdEnv = {
    NODE_ENV: "production",
    DATABASE_URL: "postgresql://user:pass@db.example.com:5432/inkarier",
    AUTH_SECRET: "a".repeat(40),
    AUTH_BASE_URL: "https://api.inkarier.id",
    GOOGLE_CLIENT_ID: "google-client-id",
    GOOGLE_CLIENT_SECRET: "google-client-secret",
    AI_SERVICE_BASE_URL: "https://ai.inkarier.internal",
    AI_SERVICE_API_KEY: "super-secret-ai-key"
  };

  it("passes with complete production configuration and defaults AI timeout >= 50000ms", () => {
    const cfg = validateEnv(baseProdEnv);
    expect(cfg.isProduction).toBe(true);
    expect(cfg.AI_SERVICE_TIMEOUT_MS).toBeGreaterThanOrEqual(50000);
  });

  it("fails closed in production if Google OAuth credentials are missing", () => {
    expect(() =>
      validateEnv({ ...baseProdEnv, GOOGLE_CLIENT_ID: "", GOOGLE_CLIENT_SECRET: "" })
    ).toThrow(/GOOGLE_CLIENT_ID/i);
  });

  it("fails closed in production if AI service URL or key is missing", () => {
    expect(() =>
      validateEnv({ ...baseProdEnv, AI_SERVICE_BASE_URL: "", AI_SERVICE_API_KEY: "" })
    ).toThrow(/AI_SERVICE_BASE_URL/i);
  });

  it("allows empty OAuth and AI keys in development/test mode", () => {
    const cfg = validateEnv({
      NODE_ENV: "test",
      DATABASE_URL: "postgresql://postgres@localhost:5432/inkarier_test",
      AUTH_SECRET: "test-secret-at-least-16-chars",
      AUTH_BASE_URL: "http://localhost:3000"
    });
    expect(cfg.isProduction).toBe(false);
    expect(cfg.AUTH_COOKIE_SAME_SITE).toBe("lax");
  });

  it("rejects SameSite=none without HTTPS and allows SameSite=none with HTTPS production", () => {
    expect(() =>
      validateEnv({
        NODE_ENV: "development",
        DATABASE_URL: "postgresql://postgres@localhost:5432/inkarier",
        AUTH_SECRET: "test-secret-at-least-16-chars",
        AUTH_BASE_URL: "http://localhost:3000",
        AUTH_COOKIE_SAME_SITE: "none"
      })
    ).toThrow(/SameSite=none|AUTH_COOKIE_SAME_SITE/i);

    const prodNone = validateEnv({ ...baseProdEnv, AUTH_COOKIE_SAME_SITE: "none" });
    expect(prodNone.AUTH_COOKIE_SAME_SITE).toBe("none");
  });
});

describe("Unit Tests — T-03 requireOnboardingComplete & T-04 OAuth-Only Security Config", () => {
  function buildOnboardingTestApp(withUser: boolean) {
    const testApp = new Hono<AppEnv>();
    testApp.use("*", async (c, next) => {
      c.set("requestId", "req-test-onboarding");
      if (withUser) {
        c.set("authUser", {
          id: "user-1",
          email: "u@example.com",
          name: "Test User",
          role: "user",
          sessionId: "sess-1"
        });
      }
      await next();
    });
    testApp.use("/core", requireOnboardingComplete);
    testApp.get("/core", (c) => c.json({ ok: true }));
    testApp.onError((err, c) => {
      if (isAppError(err)) {
        return c.json(
          { error: { code: err.code, message: err.message, details: err.details } },
          err.status as 403
        );
      }
      return c.json({ error: { code: "INTERNAL_SERVER_ERROR" } }, 500);
    });
    return testApp;
  }

  it("returns 401 when authUser is missing", async () => {
    const res = await buildOnboardingTestApp(false).request("/core");
    expect(res.status).toBe(401);
  });

  it("returns 403 ONBOARDING_REQUIRED with routing state when onboarding is incomplete", async () => {
    const spy = vi.spyOn(routingState, "getRoutingState").mockResolvedValueOnce({
      onboarding_done: false,
      has_interview_target: false,
      has_interview_session: false,
      next_step: "onboarding"
    });
    try {
      const res = await buildOnboardingTestApp(true).request("/core");
      expect(res.status).toBe(403);
      const body = (await res.json()) as {
        error: { code: string; details: { routing: { next_step: string } } };
      };
      expect(body.error.code).toBe("ONBOARDING_REQUIRED");
      expect(body.error.details.routing.next_step).toBe("onboarding");
    } finally {
      spy.mockRestore();
    }
  });

  it("allows request when onboarding is complete", async () => {
    const spy = vi.spyOn(routingState, "getRoutingState").mockResolvedValueOnce({
      onboarding_done: true,
      has_interview_target: false,
      has_interview_session: false,
      next_step: "dashboard"
    });
    try {
      const res = await buildOnboardingTestApp(true).request("/core");
      expect(res.status).toBe(200);
    } finally {
      spy.mockRestore();
    }
  });

  it("enforces Google OAuth-only config (password disabled, bearer removed, HttpOnly cookies)", () => {
    expect(authSecurityConfig.emailAndPasswordEnabled).toBe(false);
    expect(authSecurityConfig.bearerPluginEnabled).toBe(false);
    expect(authSecurityConfig.cookieHttpOnly).toBe(true);
    expect(["lax", "none", "strict"]).toContain(authSecurityConfig.cookieSameSite);
  });

  it("blocks untrusted Origin on mutations and does not expose set-auth-token via CORS", async () => {
    const untrustedMut = await app.request("/api/v1/consents", {
      method: "POST",
      headers: {
        Origin: "https://evil.example",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ consent_type: "analytics", granted: true })
    });
    expect(untrustedMut.status).toBe(403);
    expect(untrustedMut.headers.get("Access-Control-Allow-Origin")).toBeNull();

    const trustedCors = await app.request("/api/v1", {
      method: "OPTIONS",
      headers: {
        Origin: "http://localhost:5173",
        "Access-Control-Request-Method": "GET"
      }
    });
    expect(trustedCors.headers.get("Access-Control-Allow-Origin")).toBe("http://localhost:5173");
    expect(trustedCors.headers.get("Access-Control-Allow-Credentials")).toBe("true");
    const exposed = trustedCors.headers.get("Access-Control-Expose-Headers") ?? "";
    expect(exposed.toLowerCase()).not.toContain("set-auth-token");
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

describe("Unit Tests — Static Content Removal & Contract Enforcement", () => {
  it("rejects static question_source in interview session creation schema", () => {
    const parsed = createSessionSchema.safeParse({
      target_role: "Backend Engineer",
      question_source: "question_bank"
    });
    expect(parsed.success).toBe(false);
  });

  it("strips correct_option_id, explanation, and private expected_elements before exposing learning test items to clients", () => {
    const sanitized = sanitizeTestItemForClient({
      item_id: "item-1",
      test_type: "multiple_choice",
      target_dimension: "result",
      difficulty: "entry",
      prompt: "Pilih kalimat hasil terbaik.",
      context_excerpt: null,
      options: [
        { option_id: "A", text: "Baik." },
        { option_id: "B", text: "Menurunkan latensi 60%." }
      ],
      correct_option_id: "B",
      explanation: "Opsi B memiliki metrik terukur.",
      expected_elements: ["metric", "result"],
      points: 10
    });

    expect(sanitized.item_id).toBe("item-1");
    expect("correct_option_id" in sanitized).toBe(false);
    expect("explanation" in sanitized).toBe(false);
    expect("expected_elements" in sanitized).toBe(false);

    const safeGrade = sanitizeGradeResultForClient({
      score_percentage: 80,
      answer_key_token: "secret-hmac",
      correct_option_id: "B",
      expected_elements: ["action"]
    });
    expect("answer_key_token" in safeGrade).toBe(false);
    expect("correct_option_id" in safeGrade).toBe(false);
    expect("expected_elements" in safeGrade).toBe(false);
    expect(safeGrade.score_percentage).toBe(80);

    // Client submissions must reject private grading keys via strict Zod validation
    const tamperedSubmission = submitModuleAttemptSchema.safeParse({
      submissions: [{ item_id: "item-1", selected_option_id: "B", correct_option_id: "B" }],
      answer_key_token: "forged"
    });
    expect(tamperedSubmission.success).toBe(false);
  });

  it("maps BE experience levels and locales explicitly and rejects unsupported values without silent fallback (T-07)", () => {
    expect(mapBeExperienceLevelToAi("none")).toBe("entry");
    expect(mapBeExperienceLevelToAi("beginner")).toBe("junior");
    expect(mapBeExperienceLevelToAi("intermediate")).toBe("intermediate");
    expect(mapBeExperienceLevelToAi("advanced")).toBe("senior");
    expect(mapBeLocaleToAiLanguage("id-ID")).toBe("id");
    expect(mapBeLocaleToAiLanguage("en-US")).toBe("en");

    expect(() => mapBeLocaleToAiLanguage("fr-FR")).toThrow(/UNSUPPORTED_LOCALE|Unsupported interview locale/i);
    expect(() => mapBeLocaleToAiLanguage("")).toThrow(/Unsupported interview locale/i);
    expect(() => mapBeExperienceLevelToAi("executive")).toThrow(/Unsupported experience level/i);
    expect(() => mapBeExperienceLevelToAi(null)).toThrow(/Unsupported experience level/i);
  });

  it("enforces recurring mistakes threshold (>= 2 independent turns) and baseline max_modules <= 3 (T-06)", () => {
    const recurring = extractRecurringMistakes([
      {
        weaknesses: ["Hasil belum terukur", "Hasil belum terukur", "Kurang konteks awal"],
        missingAspects: ["Hasil belum terukur"]
      },
      {
        weaknesses: ["hasil belum terukur", "Peran tim kurang spesifik"],
        missingAspects: []
      }
    ]);
    // Appeared across 2 independent turns -> included; single-turn items excluded even if duplicated within 1 turn
    expect(recurring).toEqual(["Hasil belum terukur"]);

    expect(generateLearningPathSchema.safeParse({ max_modules: 3 }).success).toBe(true);
    expect(generateLearningPathSchema.safeParse({ max_modules: 4 }).success).toBe(false);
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
    question_version: "adaptive-q-v1",
    rubric_version: "star-v1-id",
    model_manifest_version: "evidence-model-v1",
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

  it("supports session report contract", async () => {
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

  it("validates Personalized Learning Path generate/grade and rejects deterministic_fallback", async () => {
    const fallbackFetch = (async () =>
      new Response(
        JSON.stringify({
          request_id: "lp-1",
          path_id: "lp-fallback",
          target_role: "Backend Engineer",
          experience_level: "junior",
          language: "id",
          summary: "Fallback",
          focus_dimensions: ["result"],
          estimated_total_minutes: 15,
          modules: [
            {
              module_id: "m1",
              order: 1,
              title: "Modul",
              target_dimension: "result",
              priority: "high",
              objective: "Latihan",
              estimated_minutes: 15,
              pass_threshold_score: 70,
              practice_tips: [],
              test_items: [
                {
                  item_id: "i1",
                  test_type: "multiple_choice",
                  target_dimension: "result",
                  difficulty: "junior",
                  prompt: "Pilih",
                  options: [
                    { option_id: "A", text: "A" },
                    { option_id: "B", text: "B" }
                  ],
                  correct_option_id: "A",
                  explanation: "Penjelasan",
                  points: 10
                }
              ]
            }
          ],
          source: "deterministic_fallback",
          metadata: { model_manifest_version: "v1" }
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )) as unknown as typeof fetch;

    await expect(
      generateLearningPathWithAi(
        {
          request_id: "lp-1",
          target_role: "Backend Engineer",
          experience_level: "junior",
          language: "id",
          weak_dimensions: ["result"],
          dimension_scores: { result: 45 },
          recurring_mistakes: [],
          max_modules: 2,
          questions_per_module: 2,
          include_test_types: ["multiple_choice", "error_spotting", "star_scenario"],
          redact_answer_keys: false
        },
        { requestId: "lp-1", idempotencyKey: "klp-1" },
        { baseUrl: "http://localhost:8000", apiKey: "secret", maxRetries: 0, fetchImpl: fallbackFetch }
      )
    ).rejects.toMatchObject({ code: "AI_SERVICE_INVALID_RESPONSE" });

    // Rejects unsupported target_dimension from AI generator
    const badDimFetch = (async () =>
      new Response(
        JSON.stringify({
          request_id: "lp-dim",
          path_id: "lp-bad-dim",
          target_role: "Backend Engineer",
          experience_level: "junior",
          language: "id",
          summary: "Bad dim",
          focus_dimensions: ["magic_dimension"],
          estimated_total_minutes: 15,
          modules: [
            {
              module_id: "m1",
              order: 1,
              title: "Modul",
              target_dimension: "magic_dimension",
              priority: "high",
              objective: "Latihan",
              estimated_minutes: 15,
              pass_threshold_score: 70,
              practice_tips: [],
              test_items: [
                {
                  item_id: "i1",
                  test_type: "multiple_choice",
                  target_dimension: "magic_dimension",
                  difficulty: "junior",
                  prompt: "Pilih",
                  options: [
                    { option_id: "A", text: "A" },
                    { option_id: "B", text: "B" }
                  ],
                  correct_option_id: "A",
                  explanation: "Penjelasan",
                  points: 10
                }
              ]
            }
          ],
          source: "llm_validated",
          metadata: { model_manifest_version: "v1" }
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )) as unknown as typeof fetch;

    await expect(
      generateLearningPathWithAi(
        {
          request_id: "lp-dim",
          target_role: "Backend Engineer",
          experience_level: "junior",
          language: "id",
          weak_dimensions: ["result"],
          dimension_scores: { result: 45 },
          recurring_mistakes: [],
          max_modules: 2,
          questions_per_module: 2,
          include_test_types: ["multiple_choice", "error_spotting", "star_scenario"],
          redact_answer_keys: false
        },
        { requestId: "lp-dim", idempotencyKey: "klp-dim" },
        { baseUrl: "http://localhost:8000", apiKey: "secret", maxRetries: 0, fetchImpl: badDimFetch }
      )
    ).rejects.toMatchObject({ code: "AI_SERVICE_INVALID_RESPONSE" });

    const gradeFetch = (async () =>
      new Response(
        JSON.stringify({
          request_id: "lg-1",
          path_id: "lp-ai-1",
          module_id: "m1",
          earned_points: 10,
          max_points: 10,
          score_percentage: 100,
          passed: true,
          pass_threshold_score: 70,
          item_results: [
            {
              item_id: "i1",
              test_type: "multiple_choice",
              target_dimension: "result",
              earned_points: 10,
              max_points: 10,
              is_correct: true,
              status: "CORRECT",
              feedback: "Tepat."
            }
          ],
          weak_dimensions_remaining: [],
          detected_mistakes: [],
          next_recommendation: "Lanjut simulasi.",
          metadata: { model_manifest_version: "v1" }
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )) as unknown as typeof fetch;

    const gradeRes = await gradeLearningPathTestWithAi(
      {
        request_id: "lg-1",
        path_id: "lp-ai-1",
        module_id: "m1",
        pass_threshold_score: 70,
        language: "id",
        answer_key_token: "tok",
        items: [
          {
            item_id: "i1",
            test_type: "multiple_choice",
            target_dimension: "result",
            difficulty: "junior",
            prompt: "Pilih",
            context_excerpt: null,
            options: [
              { option_id: "A", text: "A" },
              { option_id: "B", text: "B" }
            ],
            correct_option_id: "A",
            explanation: "Penjelasan",
            expected_elements: [],
            points: 10
          }
        ],
        submissions: [{ item_id: "i1", selected_option_id: "A" }]
      },
      { requestId: "lg-1", idempotencyKey: "klg-1" },
      { baseUrl: "http://localhost:8000", apiKey: "secret", fetchImpl: gradeFetch }
    );
    expect(gradeRes.passed).toBe(true);
    expect(gradeRes.score_percentage).toBe(100);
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

  it("sends X-Internal-API-Key + Request-Id + Idempotency-Key, does NOT retry 422, and retries transient 503 (T-05)", async () => {
    let clientErrCalls = 0;
    let capturedHeaders: Record<string, string> = {};
    const validationErrFetch = (async (_url: URL | string, init?: RequestInit) => {
      clientErrCalls += 1;
      capturedHeaders = (init?.headers ?? {}) as Record<string, string>;
      return new Response(JSON.stringify({ error: { code: "VALIDATION_ERROR" } }), {
        status: 422,
        headers: { "Content-Type": "application/json" }
      });
    }) as unknown as typeof fetch;

    await expect(
      evaluateEvidenceWithAi(
        { ...validRequest, dimensions: [...validRequest.dimensions] },
        { requestId: "r-422", idempotencyKey: "k-422" },
        {
          baseUrl: "http://localhost:8000",
          apiKey: "internal-secret",
          maxRetries: 2,
          retryBaseDelayMs: 1,
          fetchImpl: validationErrFetch
        }
      )
    ).rejects.toMatchObject({ code: "AI_SERVICE_HTTP_ERROR", statusCode: 422, retryable: false });

    expect(clientErrCalls).toBe(1);
    expect(capturedHeaders["X-Internal-API-Key"]).toBe("internal-secret");
    expect(capturedHeaders["X-Request-Id"]).toBe("r-422");
    expect(capturedHeaders["Idempotency-Key"]).toBe("k-422");

    let transientCalls = 0;
    const transientRecoverFetch = (async () => {
      transientCalls += 1;
      if (transientCalls === 1) {
        return new Response(JSON.stringify({ error: { code: "BUSY" } }), {
          status: 503,
          headers: { "Content-Type": "application/json" }
        });
      }
      return new Response(
        JSON.stringify({
          request_id: "r-503",
          extraction_status: "COMPLETED",
          evidence: [],
          missing_aspects: [],
          model_manifest_version: "v1"
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }) as unknown as typeof fetch;

    const recovered = await evaluateEvidenceWithAi(
      { ...validRequest, request_id: "r-503", dimensions: [...validRequest.dimensions] },
      { requestId: "r-503", idempotencyKey: "k-503" },
      {
        baseUrl: "http://localhost:8000",
        apiKey: "internal-secret",
        maxRetries: 2,
        retryBaseDelayMs: 1,
        fetchImpl: transientRecoverFetch
      }
    );
    expect(transientCalls).toBe(2);
    expect(recovered.request_id).toBe("r-503");
  });
});

describe("Unit Tests — T-09 Rubric Governance & Canonical Scoring Rules", () => {
  it("never forces missing/unverified dimensions or insufficient-evidence evaluations to 0", () => {
    const transcript =
      "Saat proyek akhir kampus, server API lambat karena query tanpa index. Saya menambahkan composite index di PostgreSQL.";

    const record = buildAiValidatedEvaluationRecord({
      transcript,
      extraction: {
        request_id: "req-gov-1",
        extraction_status: "COMPLETED",
        evidence: [
          {
            dimension: "situation",
            status: "EVIDENCE_FOUND",
            quote: "Saat proyek akhir kampus, server API lambat karena query tanpa index.",
            confidence: 0.9
          },
          {
            dimension: "action",
            status: "EVIDENCE_FOUND",
            quote: "Saya menambahkan composite index di PostgreSQL.",
            confidence: 0.9
          },
          {
            dimension: "result",
            status: "NOT_MENTIONED",
            quote: null
          }
        ],
        missing_aspects: ["Hasil terukur belum disebutkan."],
        overall_score: 72,
        dimension_scores: {
          SITUATION: 80,
          ACTION: 85,
          RESULT: 0 // Unverified/missing dimension must NOT be forced to 0
        },
        model_manifest_version: "evidence-model-v1"
      }
    });

    expect(record.status).toBe("SUFFICIENT");
    expect(record.dimensionResults.SITUATION.level).toBe(80);
    expect(record.dimensionResults.ACTION.level).toBe(85);
    expect(record.dimensionResults.RESULT.level).toBeNull();
    expect(record.dimensionResults.RESULT.evidence_status).toBe("NOT_MENTIONED");

    // Fabricated quotes only -> INSUFFICIENT_EVIDENCE and overallScore MUST be null (even if AI returned a number)
    const insufficientRecord = buildAiValidatedEvaluationRecord({
      transcript,
      extraction: {
        request_id: "req-gov-2",
        extraction_status: "INSUFFICIENT_EVIDENCE",
        evidence: [
          {
            dimension: "action",
            status: "EVIDENCE_FOUND",
            quote: "Kutipan fiktif yang tidak ada pada transkrip.",
            confidence: 0.9
          }
        ],
        missing_aspects: ["Bukti tidak memadai."],
        overall_score: 0,
        dimension_scores: { ACTION: 0 },
        model_manifest_version: "evidence-model-v1"
      }
    });
    expect(insufficientRecord.status).toBe("INSUFFICIENT_EVIDENCE");
    expect(insufficientRecord.overallScore).toBeNull();
    expect(insufficientRecord.dimensionResults.ACTION.level).toBeNull();
  });

  it("blocks cross-rubric-version score averaging without an approved compatibility mapping", () => {
    const sameVersion = evaluateScoreCompatibility([
      { overall_score: 75, rubric_version: "star-v1-id" },
      { overall_score: 85, rubric_version: "star-v1-id" }
    ]);
    expect(sameVersion.comparable).toBe(true);
    expect(sameVersion.rubric_versions).toEqual(["star-v1-id"]);
    expect(sameVersion.reason).toBeNull();

    const crossVersion = evaluateScoreCompatibility([
      { overall_score: 75, rubric_version: "star-v1-id" },
      { overall_score: 88, rubric_version: "star-v2-id" }
    ]);
    expect(crossVersion.comparable).toBe(false);
    expect(crossVersion.rubric_versions).toEqual(["star-v1-id", "star-v2-id"]);
    expect(crossVersion.reason).toMatch(/versi rubrik berbeda/i);
  });
});

describe("Unit Tests — T-11 Coaching & Tracking Adapters and Compatibility", () => {
  it("enforces strict tracking compatibility for empty, 1-point, compatible 2-point, and incompatible histories", () => {
    const empty = evaluateTrackingCompatibility([]);
    expect(empty.comparable).toBe(false);
    expect(empty.scored_count).toBe(0);

    const onePoint = evaluateTrackingCompatibility([
      {
        session_id: "s1",
        interview_target_id: "t1",
        target_role: "Backend Engineer",
        rubric_version: "star-v1-id",
        locale: "id-ID",
        overall_score: 78
      }
    ]);
    expect(onePoint.comparable).toBe(false);
    expect(onePoint.reason).toMatch(/Minimal 2 sesi/i);

    const twoCompatible = evaluateTrackingCompatibility([
      {
        session_id: "s1",
        interview_target_id: "t1",
        target_role: "Backend Engineer",
        rubric_version: "star-v1-id",
        locale: "id-ID",
        overall_score: 74
      },
      {
        session_id: "s2",
        interview_target_id: "t1",
        target_role: "Backend Engineer",
        rubric_version: "star-v1-id",
        locale: "id-ID",
        overall_score: 84
      }
    ]);
    expect(twoCompatible.comparable).toBe(true);
    expect(twoCompatible.reason).toBeNull();

    const diffRubric = evaluateTrackingCompatibility([
      {
        session_id: "s1",
        interview_target_id: "t1",
        target_role: "Backend Engineer",
        rubric_version: "star-v1-id",
        locale: "id-ID",
        overall_score: 74
      },
      {
        session_id: "s2",
        interview_target_id: "t1",
        target_role: "Backend Engineer",
        rubric_version: "star-v2-id",
        locale: "id-ID",
        overall_score: 84
      }
    ]);
    expect(diffRubric.comparable).toBe(false);
    expect(diffRubric.reasons.some((r) => /versi rubrik berbeda/i.test(r))).toBe(true);

    const diffTarget = evaluateTrackingCompatibility([
      {
        session_id: "s1",
        interview_target_id: "t1",
        target_role: "Backend Engineer",
        rubric_version: "star-v1-id",
        locale: "id-ID",
        overall_score: 74
      },
      {
        session_id: "s2",
        interview_target_id: "t2",
        target_role: "Frontend Engineer",
        rubric_version: "star-v1-id",
        locale: "id-ID",
        overall_score: 84
      }
    ]);
    expect(diffTarget.comparable).toBe(false);
    expect(diffTarget.reasons.some((r) => /beberapa target/i.test(r))).toBe(true);
  });

  it("handles coaching AI timeout and invalid payload safely without crashing", async () => {
    const timeoutFetch = vi.fn(async () => {
      const err = new Error("Aborted");
      err.name = "TimeoutError";
      throw err;
    });
    await expect(
      requestCoachingReviewWithAi(
        {
          request_id: "req-coach-to",
          session_id: "sess-1",
          target_role: "Backend Engineer",
          language: "id",
          turns: [{ question: "Q1", transcript: "A1", dimension_scores: {}, verified_quotes: [] }]
        },
        { requestId: "req-coach-to", idempotencyKey: "k-to" },
        {
          baseUrl: "http://ai.internal",
          apiKey: "secret-key",
          maxRetries: 0,
          fetchImpl: timeoutFetch as unknown as typeof fetch
        }
      )
    ).rejects.toMatchObject({ code: "AI_SERVICE_TIMEOUT", statusCode: 504 });

    const badPayloadFetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ malformed: true })
    }));
    await expect(
      requestCoachingSummaryWithAi(
        {
          request_id: "req-sum-bad",
          session_id: "sess-1",
          target_role: "Backend Engineer",
          language: "id",
          style: "brief",
          turns: [{ question: "Q1", transcript: "A1", dimension_scores: {}, verified_quotes: [] }]
        },
        { requestId: "req-sum-bad", idempotencyKey: "k-bad" },
        {
          baseUrl: "http://ai.internal",
          apiKey: "secret-key",
          maxRetries: 0,
          fetchImpl: badPayloadFetch as unknown as typeof fetch
        }
      )
    ).rejects.toMatchObject({ code: "AI_SERVICE_INVALID_RESPONSE", statusCode: 502 });

    await expect(
      requestCoachingInstructorWithAi(
        {
          request_id: "req-inst-bad",
          question: "Q1",
          transcript: "Saya mengerjakan proyek API.",
          target_role: "Backend Engineer",
          experience_level: "entry",
          language: "id"
        },
        { requestId: "req-inst-bad", idempotencyKey: "k-inst-bad" },
        {
          baseUrl: "http://ai.internal",
          apiKey: "secret-key",
          maxRetries: 0,
          fetchImpl: badPayloadFetch as unknown as typeof fetch
        }
      )
    ).rejects.toMatchObject({ code: "AI_SERVICE_INVALID_RESPONSE", statusCode: 502 });

    await expect(
      analyzeTrackingWithAi(
        {
          request_id: "req-trk-bad",
          user_id: "u1",
          target_role: "Backend Engineer",
          language: "id",
          records: [
            {
              record_id: "r1",
              record_type: "interview_session",
              recorded_at: "2026-12-25T10:00:00Z",
              overall_score: 80,
              dimension_scores: {},
              mistake_codes: []
            }
          ]
        },
        { requestId: "req-trk-bad", idempotencyKey: "k-trk-bad" },
        {
          baseUrl: "http://ai.internal",
          apiKey: "secret-key",
          maxRetries: 0,
          fetchImpl: badPayloadFetch as unknown as typeof fetch
        }
      )
    ).rejects.toMatchObject({ code: "AI_SERVICE_INVALID_RESPONSE", statusCode: 502 });
  });
});

describe("Unit Tests — T-12 Bilingual Locale Allowlist & Independence", () => {
  it("accepts only id-ID and en-US and rejects unsupported locales explicitly without silent fallback", async () => {
    const { supportedLocaleSchema } = await import("../src/modules/identity/schemas.js");
    const { createInterviewTargetSchema } = await import(
      "../src/modules/interview-targets/schemas.js"
    );

    expect(supportedLocaleSchema.safeParse("id-ID").success).toBe(true);
    expect(supportedLocaleSchema.safeParse("en-US").success).toBe(true);
    expect(supportedLocaleSchema.safeParse("fr-FR").success).toBe(false);
    expect(supportedLocaleSchema.safeParse("id").success).toBe(false);

    // All 4 combinations of ui_locale x interview_locale are independently valid
    const combos = [
      ["id-ID", "id-ID"],
      ["id-ID", "en-US"],
      ["en-US", "id-ID"],
      ["en-US", "en-US"]
    ] as const;
    for (const [uiLoc, interviewLoc] of combos) {
      expect(supportedLocaleSchema.parse(uiLoc)).toBe(uiLoc);
      const tgt = createInterviewTargetSchema.parse({
        target_role: "Software Engineer",
        interview_language: interviewLoc
      });
      expect(tgt.interview_language).toBe(interviewLoc);
    }

    // Unsupported interview_language fails explicitly
    expect(
      createInterviewTargetSchema.safeParse({
        target_role: "Software Engineer",
        interview_language: "ja-JP"
      }).success
    ).toBe(false);
    expect(
      createSessionSchema.safeParse({
        target_role: "Software Engineer",
        locale: "de-DE"
      }).success
    ).toBe(false);
  });
});

describe("Unit Tests — T-14 Redis-Backed Distributed Rate Limiting", () => {
  it("validates RATE_LIMIT_STORE and REDIS_URL production safety rules", () => {
    expect(() =>
      validateEnv({
        NODE_ENV: "development",
        DATABASE_URL: "postgresql://postgres@localhost:5432/inkarier",
        AUTH_SECRET: "12345678901234567890123456789012",
        RATE_LIMIT_STORE: "redis",
        REDIS_URL: ""
      })
    ).toThrow(/RATE_LIMIT_STORE=redis requires REDIS_URL/i);

    expect(() =>
      validateEnv({
        NODE_ENV: "production",
        DATABASE_URL: "postgresql://postgres@localhost:5432/inkarier",
        AUTH_SECRET: "12345678901234567890123456789012",
        AUTH_BASE_URL: "https://api.inkarier.id",
        GOOGLE_CLIENT_ID: "gid",
        GOOGLE_CLIENT_SECRET: "gsec",
        AI_SERVICE_BASE_URL: "https://ai.inkarier.internal",
        AI_SERVICE_API_KEY: "aikey",
        RATE_LIMIT_STORE: "memory"
      })
    ).toThrow(/RATE_LIMIT_STORE=memory is forbidden in production/i);
  });

  it("enforces cross-instance consistency, atomic concurrency, window reset, auth isolation, trusted proxy, fail-closed outage, and clean shutdown over real TCP Redis", async () => {
    const mockRedis = createMockRedisServer();
    const redisUrl = await mockRedis.listen();

    // Two completely independent RedisRateLimitStore instances sharing one Redis backend
    const storeA = new RedisRateLimitStore(redisUrl, {
      connectTimeoutMs: 1000,
      commandTimeoutMs: 500
    });
    const storeB = new RedisRateLimitStore(redisUrl, {
      connectTimeoutMs: 1000,
      commandTimeoutMs: 500
    });

    try {
      expect(await storeA.ping()).toBe(true);
      expect(await storeB.ping()).toBe(true);

      // Keys never embed raw PII / user IDs in plaintext
      const rlKey = buildRateLimitKey({
        keyPrefix: "inkarier",
        envName: "test",
        bucket: "evaluation",
        rawIdentity: "user:sensitive-user-123"
      });
      expect(rlKey).toMatch(/^inkarier:test:rl:evaluation:[a-f0-9]{24}$/);
      expect(rlKey).not.toContain("sensitive-user-123");

      const makeApp = (store: RedisRateLimitStore, trustProxy: boolean) => {
        const testApp = new Hono<AppEnv>();
        testApp.use("*", requestIdMiddleware);
        testApp.use("*", async (c, next) => {
          const fakeUser = c.req.header("x-test-user");
          if (fakeUser) {
            c.set("authUser", { id: fakeUser, email: `${fakeUser}@t.dev`, name: fakeUser, role: "user" });
          }
          await next();
        });
        testApp.use(
          "/expensive",
          rateLimit({
            bucket: "evaluation",
            limit: 3,
            windowMs: 300,
            store,
            trustProxy,
            failClosedOnStoreError: true
          })
        );
        testApp.get("/expensive", (c) => c.json({ ok: true }));
        testApp.onError((err, c) => {
          if (isAppError(err)) {
            return c.json(
              {
                error: { code: err.code, message: err.message, retryable: err.retryable },
                request_id: c.get("requestId")
              },
              err.status as 429
            );
          }
          return c.json({ error: { code: "INTERNAL_SERVER_ERROR" } }, 500);
        });
        return testApp;
      };

      const instanceA = makeApp(storeA, false);
      const instanceB = makeApp(storeB, false);

      // 1. Cross-instance consistency + concurrency (5 concurrent requests split across Instance A & B -> exactly 3 allowed, 2 rejected 429)
      const concurrent = await Promise.all([
        instanceA.request("/expensive", { headers: { "x-test-user": "user-alpha" } }),
        instanceB.request("/expensive", { headers: { "x-test-user": "user-alpha" } }),
        instanceA.request("/expensive", { headers: { "x-test-user": "user-alpha" } }),
        instanceB.request("/expensive", { headers: { "x-test-user": "user-alpha" } }),
        instanceA.request("/expensive", { headers: { "x-test-user": "user-alpha" } })
      ]);
      const statuses = concurrent.map((r) => r.status).sort();
      expect(statuses).toEqual([200, 200, 200, 429, 429]);

      const blocked = concurrent.find((r) => r.status === 429)!;
      expect(blocked.headers.get("Retry-After")).toBeTruthy();
      expect(blocked.headers.get("X-RateLimit-Limit")).toBe("3");
      expect(blocked.headers.get("X-RateLimit-Remaining")).toBe("0");
      const blockedJson = (await blocked.json()) as {
        error: { code: string };
        request_id: string;
      };
      expect(blockedJson.error.code).toBe("RATE_LIMITED");
      expect(blockedJson.request_id).toBeTruthy();

      // 2. Auth-user isolation: user-beta is completely unaffected by user-alpha's exhaustion
      const betaRes = await instanceB.request("/expensive", {
        headers: { "x-test-user": "user-beta" }
      });
      expect(betaRes.status).toBe(200);

      // 3. Window reset behavior: after 350ms window expires, user-alpha is allowed again
      await new Promise((r) => setTimeout(r, 350));
      const afterReset = await instanceA.request("/expensive", {
        headers: { "x-test-user": "user-alpha" }
      });
      expect(afterReset.status).toBe(200);

      // 4. Untrusted X-Forwarded-For spoofing ignored when TRUST_PROXY=false
      mockRedis.clear();
      const spoof1 = await instanceA.request("/expensive", {
        headers: { "x-forwarded-for": "1.1.1.1" }
      });
      const spoof2 = await instanceA.request("/expensive", {
        headers: { "x-forwarded-for": "2.2.2.2" }
      });
      const spoof3 = await instanceA.request("/expensive", {
        headers: { "x-forwarded-for": "3.3.3.3" }
      });
      const spoof4 = await instanceA.request("/expensive", {
        headers: { "x-forwarded-for": "4.4.4.4" }
      });
      expect([spoof1.status, spoof2.status, spoof3.status, spoof4.status]).toEqual([
        200, 200, 200, 429
      ]);

      // When TRUST_PROXY=true, distinct client IPs are tracked separately
      mockRedis.clear();
      const proxiedApp = makeApp(storeA, true);
      const p1 = await proxiedApp.request("/expensive", {
        headers: { "x-forwarded-for": "10.0.0.1" }
      });
      const p2 = await proxiedApp.request("/expensive", {
        headers: { "x-forwarded-for": "10.0.0.2" }
      });
      const p3 = await proxiedApp.request("/expensive", {
        headers: { "x-forwarded-for": "10.0.0.3" }
      });
      const p4 = await proxiedApp.request("/expensive", {
        headers: { "x-forwarded-for": "10.0.0.4" }
      });
      expect([p1.status, p2.status, p3.status, p4.status]).toEqual([200, 200, 200, 200]);

      // 5. Redis outage fails CLOSED on high-cost routes with 503 RATE_LIMIT_BACKEND_UNAVAILABLE (no Redis leak)
      mockRedis.setError(true);
      const outageRes = await instanceA.request("/expensive", {
        headers: { "x-test-user": "user-gamma" }
      });
      expect(outageRes.status).toBe(503);
      const outageJson = (await outageRes.json()) as { error: { code: string; message: string } };
      expect(outageJson.error.code).toBe("RATE_LIMIT_BACKEND_UNAVAILABLE");
      expect(outageJson.error.message).not.toMatch(/redis|simulated/i);

      // 6. Local non-distributed dev/test memory store works cleanly without external Redis
      const memStore = new MemoryRateLimitStore();
      expect(memStore.mode).toBe("memory");
      expect((await memStore.consume("k1", 1, 1000)).allowed).toBe(true);
      expect((await memStore.consume("k1", 1, 1000)).allowed).toBe(false);
      await memStore.close();
    } finally {
      await Promise.all([storeA.close(), storeB.close()]);
      await mockRedis.close();
    }
  });
});

describe("Unit Tests — T-16 Legacy Schema Deprecation & Active Consumer Guard", () => {
  it("exports all 22 active schema tables and keeps deprecated/legacy endpoints unmounted (404)", async () => {
    const schema = await import("../src/db/schema/index.js");
    const activeTableExports = [
      "user",
      "session",
      "account",
      "verification",
      "userProfiles",
      "userSettings",
      "userConsents",
      "userActivityDays",
      "interviewTargets",
      "interviewSessions",
      "interviewTurns",
      "interviewTurnAttempts",
      "turnEvaluations",
      "interviewReports",
      "coachingArtifacts",
      "learningPaths",
      "learningPathModuleAttempts",
      "rubricVersions",
      "modelManifests",
      "contentRevisions",
      "auditLogs",
      "idempotencyRecords"
    ] as const;
    for (const key of activeTableExports) {
      expect(schema[key]).toBeDefined();
    }

    // Verify completely unmounted legacy top-level routes return 404
    for (const legacyPath of [
      "/api/v1/learning-resources",
      "/api/v1/dev/outbox",
      "/api/v1/riasec",
      "/api/v1/careers"
    ]) {
      const res = await app.request(legacyPath);
      expect(res.status).toBe(404);
    }

    // Legacy sub-paths under auth-guarded prefixes fail closed (401 unauthenticated; 404 authenticated)
    for (const guardedLegacyPath of ["/api/v1/learning/units", "/api/v1/admin/questions"]) {
      const res = await app.request(guardedLegacyPath);
      expect(res.status).toBe(401);
    }
  });
});

describe("Unit Tests — Mock AI Isolation Guard", () => {
  it("refuses to create Mock AI server in production", () => {
    const prevEnv = process.env.NODE_ENV;
    try {
      process.env.NODE_ENV = "production";
      expect(() => createMockAiServer()).toThrow(/forbidden in production/i);
    } finally {
      process.env.NODE_ENV = prevEnv;
    }
  });
});
