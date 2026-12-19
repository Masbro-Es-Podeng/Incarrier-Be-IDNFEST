import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import app from "../src/app.js";
import { seedFixtureData } from "../src/db/seed/seed-fixture.js";
import { createMockAiServer } from "./mock-ai-server.js";

const MOCK_AI_KEY = "test-integration-ai-key";
let mockAiServer: Server;
let originalAiBaseUrl: string | undefined;
let originalAiKey: string | undefined;

async function req(
  path: string,
  options: {
    method?: string;
    token?: string;
    body?: unknown;
    headers?: Record<string, string>;
  } = {}
) {
  const headers: Record<string, string> = {
    ...(options.headers ?? {})
  };
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const res = await app.request(path, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined
  });

  const text = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    json = { raw: text };
  }
  return { status: res.status, headers: res.headers, json };
}

async function registerUser(email: string, name: string, password = "Password123!") {
  const res = await req("/api/auth/sign-up/email", {
    method: "POST",
    body: { email, name, password }
  });
  expect(res.status).toBe(200);
  const token =
    (res.json.token as string | undefined) ?? res.headers.get("set-auth-token") ?? "";
  expect(token.length).toBeGreaterThan(10);
  return { token, user: res.json.user as { id: string; email: string; name: string } };
}

describe("INKARIER Backend — Full End-to-End Integration Suite (AC-01..AC-16)", () => {
  const suffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  const userAEmail = `usera-${suffix}@example.com`;
  const userBEmail = `userb-${suffix}@example.com`;

  let tokenA = "";
  let tokenB = "";
  let prepRunId = "";
  let session3Id = "";
  let session5Id = "";
  let firstTurnId = "";
  let firstAttemptId = "";
  let firstSkillId = "";
  let firstRoadmapItemId = "";
  let firstResourceId = "";
  let firstRecId = "";

  beforeAll(async () => {
    await seedFixtureData();

    originalAiBaseUrl = process.env.AI_SERVICE_BASE_URL;
    originalAiKey = process.env.AI_SERVICE_API_KEY;

    mockAiServer = createMockAiServer({ expectedApiKey: MOCK_AI_KEY });
    await new Promise<void>((resolve) => {
      mockAiServer.listen(0, "127.0.0.1", () => resolve());
    });
    const addr = mockAiServer.address() as AddressInfo;
    process.env.AI_SERVICE_BASE_URL = `http://127.0.0.1:${addr.port}`;
    process.env.AI_SERVICE_API_KEY = MOCK_AI_KEY;
  });

  afterAll(async () => {
    if (originalAiBaseUrl !== undefined) process.env.AI_SERVICE_BASE_URL = originalAiBaseUrl;
    if (originalAiKey !== undefined) process.env.AI_SERVICE_API_KEY = originalAiKey;
    if (mockAiServer?.listening) {
      await new Promise<void>((resolve) => mockAiServer.close(() => resolve()));
    }
  });

  it("exposes liveness & readiness health checks", async () => {
    const live = await req("/health/live");
    expect(live.status).toBe(200);
    expect(live.json.status).toBe("ok");

    const ready = await req("/health/ready");
    expect(ready.status).toBe(200);
    expect(ready.json.status).toBe("ready");
  });

  it("AC-01: protects private routes and supports register + login + routing state", async () => {
    const unauth = await req("/api/v1/me");
    expect(unauth.status).toBe(401);

    const regA = await registerUser(userAEmail, "Azka Tester");
    tokenA = regA.token;

    const regB = await registerUser(userBEmail, "User B Isolation");
    tokenB = regB.token;

    const login = await req("/api/auth/sign-in/email", {
      method: "POST",
      body: { email: userAEmail, password: "Password123!" }
    });
    expect(login.status).toBe(200);

    const me = await req("/api/v1/me", { token: tokenA });
    expect(me.status).toBe(200);
    const data = me.json.data as Record<string, unknown>;
    expect(data.email).toBe(userAEmail);
    expect((data.routing as Record<string, unknown>).next_step).toBe("onboarding");

    // Admin route must be forbidden for normal user
    const adminCheck = await req("/api/v1/admin/questions", { token: tokenA });
    expect(adminCheck.status).toBe(403);
  });

  it("M02: completes onboarding and manages separated consents", async () => {
    const onboard = await req("/api/v1/onboarding", {
      method: "PATCH",
      token: tokenA,
      body: {
        user_category: "fresh_graduate",
        experience_level: "beginner",
        education_context: "S1 Informatika",
        field_of_interest: ["backend", "api"],
        target_role: "Backend Developer",
        career_goals: "Menjadi Backend Developer yang handal",
        complete: true
      }
    });
    expect(onboard.status).toBe(200);

    const grantMic = await req("/api/v1/consents", {
      method: "POST",
      token: tokenA,
      body: { consent_type: "microphone", granted: true, policy_version: "v1" }
    });
    expect(grantMic.status).toBe(201);
    const consentId = ((grantMic.json.data as Record<string, unknown>).consent as Record<string, unknown>).id as string;

    const revokeMic = await req(`/api/v1/consents/${consentId}/revoke`, {
      method: "POST",
      token: tokenA
    });
    expect(revokeMic.status).toBe(200);
  });

  it("AC-02 & AC-03: RIASEC autosave, resume, deterministic scoring, exploratory label & retake", async () => {
    const instRes = await req("/api/v1/assessments/riasec", { token: tokenA });
    expect(instRes.status).toBe(200);
    const instData = instRes.json.data as {
      instrument: { version: string; exploratory: boolean };
      items: Array<{ id: string; dimension: string }>;
    };
    expect(instData.instrument.exploratory).toBe(true);
    expect(instData.items).toHaveLength(18);

    // Autosave partial answers
    const partialAnswers: Record<string, number> = {};
    for (const item of instData.items.slice(0, 6)) {
      partialAnswers[item.id] = 4;
    }
    const draftSave = await req("/api/v1/assessments/riasec/draft", {
      method: "PUT",
      token: tokenA,
      body: { instrument_version: instData.instrument.version, answers: partialAnswers }
    });
    expect(draftSave.status).toBe(200);
    expect((draftSave.json.data as Record<string, unknown>).answered_count).toBe(6);

    // Resume draft
    const draftResume = await req("/api/v1/assessments/riasec/draft", { token: tokenA });
    expect(draftResume.status).toBe(200);
    expect((draftResume.json.data as Record<string, unknown>).answered_count).toBe(6);

    // Submit all 18 answers
    const fullAnswers: Record<string, number> = {};
    for (const item of instData.items) {
      fullAnswers[item.id] = item.dimension === "I" ? 5 : item.dimension === "R" ? 4 : 3;
    }
    const submitRes = await req("/api/v1/assessments/riasec/submit", {
      method: "POST",
      token: tokenA,
      body: { instrument_version: instData.instrument.version, answers: fullAnswers }
    });
    expect(submitRes.status).toBe(201);
    const submitData = submitRes.json.data as Record<string, unknown>;
    expect(submitData.exploratory).toBe(true);
    expect(typeof submitData.top_code).toBe("string");

    // Retake creates a new draft without erasing submitted attempt
    const retakeRes = await req("/api/v1/assessments/riasec/retake", {
      method: "POST",
      token: tokenA
    });
    expect(retakeRes.status).toBe(201);

    const attemptsRes = await req("/api/v1/assessments/riasec/attempts", { token: tokenA });
    expect(attemptsRes.status).toBe(200);
    expect(((attemptsRes.json.data as Record<string, unknown>).attempts as unknown[]).length).toBeGreaterThanOrEqual(2);
  });

  it("AC-15 & AC-16: Personalization failure + retry + cache reuse + truthful empty dashboard", async () => {
    const failedPrep = await req("/api/v1/personalization/prepare", {
      method: "POST",
      token: tokenA,
      body: { simulate_fail_step: "recommendation_setup" }
    });
    expect(failedPrep.status).toBe(201);
    const failedData = failedPrep.json.data as { id: string; status: string };
    expect(failedData.status).toBe("failed");
    prepRunId = failedData.id;

    const retried = await req(`/api/v1/personalization/preparation/${prepRunId}/retry`, {
      method: "POST",
      token: tokenA
    });
    expect(retried.status).toBe(200);
    expect((retried.json.data as Record<string, unknown>).status).toBe("completed");

    // Second call with unchanged context reuses cached completed run
    const cached = await req("/api/v1/personalization/prepare", {
      method: "POST",
      token: tokenA
    });
    expect(cached.status).toBe(200);
    expect((cached.json.data as Record<string, unknown>).cached).toBe(true);

    // Dashboard shows truthful zero interview/skill stats
    const dash = await req("/api/v1/dashboard", { token: tokenA });
    expect(dash.status).toBe(200);
    const dashData = dash.json.data as Record<string, unknown>;
    expect((dashData.interview_summary as Record<string, unknown>).total_sessions).toBe(0);
  });

  it("AC-04 & M05-M07: Career catalog, recommendations, compare, hide, skills (unknown != 0), roadmap, learning hub", async () => {
    const careers = await req("/api/v1/careers", { token: tokenA });
    expect(careers.status).toBe(200);

    const detail = await req("/api/v1/careers/backend-developer", { token: tokenA });
    expect(detail.status).toBe(200);
    expect((detail.json.data as Record<string, unknown>).provenance).toBeDefined();

    const compare = await req("/api/v1/careers/compare", {
      method: "POST",
      token: tokenA,
      body: { slugs: ["backend-developer", "frontend-developer"] }
    });
    expect(compare.status).toBe(200);

    const recs = await req("/api/v1/career-recommendations", { token: tokenA });
    expect(recs.status).toBe(200);
    const recList = (recs.json.data as { recommendations: Array<{ id: string }> }).recommendations;
    expect(recList.length).toBeGreaterThan(0);
    firstRecId = recList[0]!.id;

    const hide = await req(`/api/v1/career-recommendations/${firstRecId}/hide`, {
      method: "POST",
      token: tokenA
    });
    expect(hide.status).toBe(200);

    const setTargets = await req("/api/v1/profile/target-careers", {
      method: "PUT",
      token: tokenA,
      body: { career_slugs: ["backend-developer"], primary_slug: "backend-developer" }
    });
    expect(setTargets.status).toBe(200);

    // Skill profile: untracked skills must be status="unknown" and self_rating=null (not 0)
    const skillProf = await req("/api/v1/skill-profile", { token: tokenA });
    expect(skillProf.status).toBe(200);
    const skillItems = (skillProf.json.data as { skills: Array<{ skill_id: string; status: string; self_rating: number | null }> }).skills;
    expect(skillItems.length).toBeGreaterThan(0);
    expect(skillItems[0]!.status).toBe("unknown");
    expect(skillItems[0]!.self_rating).toBeNull();
    firstSkillId = skillItems[0]!.skill_id;

    const patchSkill = await req(`/api/v1/skills/${firstSkillId}/progress`, {
      method: "PATCH",
      token: tokenA,
      body: { status: "learning", self_rating: 3, evidence_note: "Sudah membuat REST API di proyek kuliah." }
    });
    expect(patchSkill.status).toBe(200);

    const addEvidence = await req(`/api/v1/skills/${firstSkillId}/evidence`, {
      method: "POST",
      token: tokenA,
      body: {
        evidence_type: "project",
        title: "API Tugas Akhir",
        description: "Membangun 10 endpoint REST API dengan Hono dan PostgreSQL."
      }
    });
    expect(addEvidence.status).toBe(201);

    // Roadmap
    const roadmap = await req("/api/v1/roadmap", { token: tokenA });
    expect(roadmap.status).toBe(200);
    const roadmapItemsList = (roadmap.json.data as { items: Array<{ id: string }> }).items;
    expect(roadmapItemsList.length).toBeGreaterThan(0);
    firstRoadmapItemId = roadmapItemsList[0]!.id;

    const patchRoadmap = await req(`/api/v1/roadmap/items/${firstRoadmapItemId}`, {
      method: "PATCH",
      token: tokenA,
      body: { status: "learning" }
    });
    expect(patchRoadmap.status).toBe(200);

    // Learning Hub
    const learning = await req("/api/v1/learning-resources", { token: tokenA });
    expect(learning.status).toBe(200);
    const resources = (learning.json.data as { resources: Array<{ id: string }> }).resources;
    expect(resources.length).toBeGreaterThan(0);
    firstResourceId = resources[0]!.id;

    const bookmark = await req(`/api/v1/learning-resources/${firstResourceId}/bookmark`, {
      method: "POST",
      token: tokenA,
      body: { is_bookmarked: true }
    });
    expect(bookmark.status).toBe(200);

    const learnProg = await req(`/api/v1/learning-resources/${firstResourceId}/progress`, {
      method: "PATCH",
      token: tokenA,
      body: { is_completed: true, progress_percent: 100 }
    });
    expect(learnProg.status).toBe(200);
  });

  it("AC-05, AC-07, AC-08, AC-09: Interview 3 & 5 questions, transcript edit, idempotency, fake quote rejection, insufficient evidence, retry, report & progress", async () => {
    // 5-question session
    const sess5 = await req("/api/v1/interview/sessions", {
      method: "POST",
      token: tokenA,
      body: {
        career_slug: "backend-developer",
        target_role: "Backend Developer",
        experience_level: "beginner",
        locale: "id-ID",
        modality: "text",
        total_questions: 5
      }
    });
    expect(sess5.status).toBe(201);
    const sess5Data = sess5.json.data as { session: { id: string }; turns: unknown[] };
    expect(sess5Data.turns).toHaveLength(5);
    session5Id = sess5Data.session.id;

    // 3-question session
    const sess3 = await req("/api/v1/interview/sessions", {
      method: "POST",
      token: tokenA,
      body: {
        career_slug: "backend-developer",
        target_role: "Backend Developer",
        experience_level: "beginner",
        locale: "id-ID",
        modality: "voice",
        total_questions: 3
      }
    });
    expect(sess3.status).toBe(201);
    const sess3Data = sess3.json.data as {
      session: { id: string };
      turns: Array<{ id: string }>;
    };
    expect(sess3Data.turns).toHaveLength(3);
    session3Id = sess3Data.session.id;
    firstTurnId = sess3Data.turns[0]!.id;

    // Pause & resume
    expect((await req(`/api/v1/interview/sessions/${session3Id}/pause`, { method: "POST", token: tokenA })).status).toBe(200);
    const resumed = await req(`/api/v1/interview/sessions/${session3Id}/resume`, { method: "POST", token: tokenA });
    expect(resumed.status).toBe(200);
    expect((resumed.json.data as Record<string, unknown>).auto_open_mic).toBe(false);

    // Create attempt + edit transcript (AC-07)
    const createAtt = await req(`/api/v1/interview/sessions/${session3Id}/turns/${firstTurnId}/attempts`, {
      method: "POST",
      token: tokenA,
      body: {
        transcript_text: "Saat proyek kampus API lambat.",
        transcript_source: "voice",
        stt_confidence: 0.87
      }
    });
    expect(createAtt.status).toBe(201);
    firstAttemptId = (createAtt.json.data as { id: string }).id;

    const editedText =
      "Saat mengerjakan proyek tugas akhir kampus, endpoint pendaftaran mengalami error 500 ketika beban tinggi. " +
      "Tugas saya sebagai backend developer adalah mengidentifikasi penyebab bug dan memperbaikinya sebelum demo. " +
      "Saya memeriksa log PostgreSQL, menambahkan composite index pada kolom pencarian, serta menambahkan validasi Zod. " +
      "Hasilnya waktu respons turun drastis dan seluruh pengujian berjalan stabil tanpa error.";

    const editRes = await req(`/api/v1/interview/attempts/${firstAttemptId}/transcript`, {
      method: "PATCH",
      token: tokenA,
      body: { transcript_text: editedText }
    });
    expect(editRes.status).toBe(200);
    expect((editRes.json.data as Record<string, unknown>).transcript_edited).toBe(true);
    expect((editRes.json.data as Record<string, unknown>).transcript_version).toBe(2);

    // Submit with Idempotency-Key
    const idemKey = `idem-eval-${suffix}`;
    const submit1 = await req(`/api/v1/interview/attempts/${firstAttemptId}/submit`, {
      method: "POST",
      token: tokenA,
      headers: { "Idempotency-Key": idemKey }
    });
    expect(submit1.status).toBe(201);
    const eval1 = (submit1.json.data as { evaluation: { status: string; overall_score: number | null; evidence_quotes: unknown[] } }).evaluation;
    expect(eval1.status).toBe("SUFFICIENT");
    expect(typeof eval1.overall_score).toBe("number");
    expect(eval1.evidence_quotes.length).toBeGreaterThanOrEqual(3);

    // Duplicate submission with same key -> idempotent replay
    const submitReplay = await req(`/api/v1/interview/attempts/${firstAttemptId}/submit`, {
      method: "POST",
      token: tokenA,
      headers: { "Idempotency-Key": idemKey }
    });
    expect(submitReplay.status).toBe(200);
    expect((submitReplay.json.data as Record<string, unknown>).idempotent_replay).toBe(true);

    // Retry attempt creates new evaluation without deleting previous
    const retryRes = await req(`/api/v1/interview/attempts/${firstAttemptId}/retry`, {
      method: "POST",
      token: tokenA
    });
    expect(retryRes.status).toBe(201);
    expect(((retryRes.json.data as Record<string, unknown>).evaluation as Record<string, unknown>).evaluation_number).toBe(2);

    // Turn 2: Fake quote from AI MUST be rejected and yield INSUFFICIENT_EVIDENCE + overall_score = null (AC-08)
    const turn2Id = sess3Data.turns[1]!.id;
    const fakeAtt = await req(`/api/v1/interview/sessions/${session3Id}/turns/${turn2Id}/attempts`, {
      method: "POST",
      token: tokenA,
      body: {
        transcript_text: "[[MOCK_FAKE_QUOTE]] Saya membantu tim menyelesaikan proyek akhir semester tepat waktu bersama teman sekelas.",
        transcript_source: "text"
      }
    });
    const fakeAttId = (fakeAtt.json.data as { id: string }).id;
    const fakeEvalRes = await req(`/api/v1/interview/attempts/${fakeAttId}/submit`, {
      method: "POST",
      token: tokenA,
      headers: { "Idempotency-Key": `idem-fake-${suffix}` }
    });
    expect(fakeEvalRes.status).toBe(201);
    const fakeEval = (fakeEvalRes.json.data as { evaluation: { status: string; overall_score: number | null; rejected_evidence_count: number } }).evaluation;
    expect(fakeEval.status).toBe("INSUFFICIENT_EVIDENCE");
    expect(fakeEval.overall_score).toBeNull();
    expect(fakeEval.rejected_evidence_count).toBeGreaterThan(0);

    // Turn 3: Insufficient evidence -> overall_score = null
    const turn3Id = sess3Data.turns[2]!.id;
    const insuffAtt = await req(`/api/v1/interview/sessions/${session3Id}/turns/${turn3Id}/attempts`, {
      method: "POST",
      token: tokenA,
      body: {
        transcript_text: "[[MOCK_INSUFFICIENT]] Ya pernah.",
        transcript_source: "text"
      }
    });
    const insuffAttId = (insuffAtt.json.data as { id: string }).id;
    const insuffEvalRes = await req(`/api/v1/interview/attempts/${insuffAttId}/submit`, {
      method: "POST",
      token: tokenA,
      headers: { "Idempotency-Key": `idem-insuff-${suffix}` }
    });
    expect(insuffEvalRes.status).toBe(201);
    const insuffEval = (insuffEvalRes.json.data as { evaluation: { status: string; overall_score: number | null } }).evaluation;
    expect(insuffEval.status).toBe("INSUFFICIENT_EVIDENCE");
    expect(insuffEval.overall_score).toBeNull();

    // Invalid AI response rejected with 502; fallback produces honest null score
    const invalidAtt = await req(`/api/v1/interview/sessions/${session3Id}/turns/${turn3Id}/attempts`, {
      method: "POST",
      token: tokenA,
      body: {
        transcript_text: "[[MOCK_INVALID_RESPONSE]] Jawaban ini menguji validasi skema response AI.",
        transcript_source: "text"
      }
    });
    const invalidAttId = (invalidAtt.json.data as { id: string }).id;
    const invalidSubmit = await req(`/api/v1/interview/attempts/${invalidAttId}/submit`, {
      method: "POST",
      token: tokenA,
      headers: { "Idempotency-Key": `idem-invalid-${suffix}` }
    });
    expect(invalidSubmit.status).toBe(502);

    const fallbackSubmit = await req(`/api/v1/interview/attempts/${invalidAttId}/submit`, {
      method: "POST",
      token: tokenA,
      headers: { "Idempotency-Key": `idem-fallback-${suffix}` },
      body: { allow_fallback_on_ai_error: true }
    });
    expect(fallbackSubmit.status).toBe(201);
    const fbEval = (fallbackSubmit.json.data as { evaluation: { overall_score: number | null; evaluator_source: string } }).evaluation;
    expect(fbEval.overall_score).toBeNull();
    expect(fbEval.evaluator_source).toBe("safe_fallback_no_ai");

    // Report (AC-09) & Progress
    const reportRes = await req(`/api/v1/interview/sessions/${session3Id}/report`, { token: tokenA });
    expect(reportRes.status).toBe(200);
    const reportData = reportRes.json.data as {
      summary: { weak_turn_ids: string[] };
      evaluation_limits: string;
    };
    expect(reportData.summary.weak_turn_ids.length).toBeGreaterThan(0);
    expect(reportData.evaluation_limits.length).toBeGreaterThan(10);

    const progressRes = await req("/api/v1/progress", { token: tokenA });
    expect(progressRes.status).toBe(200);
    expect(((progressRes.json.data as Record<string, unknown>).interview_stats as Record<string, unknown>).total_sessions).toBe(2);
  });

  it("AC-11 & AC-12: Cross-account isolation, settings, privacy export, delete session & delete account", async () => {
    // User B MUST NOT access User A's preparation, session, or report
    expect([403, 404]).toContain(
      (await req(`/api/v1/personalization/preparation/${prepRunId}`, { token: tokenB })).status
    );
    expect((await req(`/api/v1/interview/sessions/${session3Id}`, { token: tokenB })).status).toBe(404);
    expect((await req(`/api/v1/interview/sessions/${session3Id}/report`, { token: tokenB })).status).toBe(404);
    expect((await req(`/api/v1/interview/sessions/${session3Id}`, { method: "DELETE", token: tokenB })).status).toBe(404);

    // Settings
    const patchSettings = await req("/api/v1/settings", {
      method: "PATCH",
      token: tokenA,
      body: {
        subtitle_enabled: true,
        contrast_mode: "high",
        reduced_motion: true,
        input_method: "text"
      }
    });
    expect(patchSettings.status).toBe(200);
    expect((patchSettings.json.data as Record<string, unknown>).contrast_mode).toBe("high");

    // Privacy Export
    const exported = await req("/api/v1/privacy/export", { token: tokenA });
    expect(exported.status).toBe(200);
    expect(((exported.json.data as Record<string, unknown>).interview_sessions as unknown[]).length).toBe(2);

    // Delete single session
    const delSess = await req(`/api/v1/interview/sessions/${session5Id}`, {
      method: "DELETE",
      token: tokenA
    });
    expect(delSess.status).toBe(200);
    expect((await req(`/api/v1/interview/sessions/${session5Id}`, { token: tokenA })).status).toBe(404);

    // Delete both test accounts cleanly
    expect((await req("/api/v1/account", { method: "DELETE", token: tokenA })).status).toBe(200);
    expect((await req("/api/v1/account", { method: "DELETE", token: tokenB })).status).toBe(200);

    // Deleted account token must no longer authenticate
    expect((await req("/api/v1/me", { token: tokenA })).status).toBe(401);
  });
});
