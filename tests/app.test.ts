import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import app from "../src/app.js";
import {
  LEARNING_LESSONS,
  isObjectiveActivity
} from "../src/content/learning/index.js";
import type { Activity } from "../src/content/learning/index.js";
import { db } from "../src/db/client.js";
import { user as userTable } from "../src/db/schema/auth.js";
import { interviewSessions, interviewTurns } from "../src/db/schema/interview.js";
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

describe("INKARIER Backend — Interview Preparation Platform Integration Suite", () => {
  const suffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  const userAEmail = `usera-${suffix}@example.com`;
  const userBEmail = `userb-${suffix}@example.com`;
  const adminEmail = `admin-${suffix}@example.com`;

  let tokenA = "";
  let tokenB = "";
  let tokenAdmin = "";
  let targetId = "";
  let deferredSessionId = "";
  let aiSessionId = "";
  let turn1Id = "";
  let turn2Id = "";
  let turn3Id = "";
  let attempt1Id = "";
  let unitId = "";
  let lessonId = "";

  beforeAll(async () => {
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

  it("exposes liveness, readiness, and unmounted legacy routes", async () => {
    const live = await req("/health/live");
    expect(live.status).toBe(200);
    expect(live.json.status).toBe("ok");

    const ready = await req("/health/ready");
    expect(ready.status).toBe(200);
    expect(ready.json.status).toBe("ready");
  });

  it("handles authentication, profile, onboarding, consents, and truthful empty states", async () => {
    expect((await req("/api/v1/me")).status).toBe(401);

    const regA = await registerUser(userAEmail, "Azka Interviewee");
    tokenA = regA.token;

    const regB = await registerUser(userBEmail, "User B Isolation");
    tokenB = regB.token;

    const regAdmin = await registerUser(adminEmail, "Admin Content");
    tokenAdmin = regAdmin.token;
    await db.update(userTable).set({ role: "admin" }).where(eq(userTable.email, adminEmail));

    const me = await req("/api/v1/me", { token: tokenA });
    expect(me.status).toBe(200);
    const routing = (me.json.data as { routing: Record<string, unknown> }).routing;
    expect(routing.next_step).toBe("onboarding");
    expect(routing.riasec_done).toBeUndefined();

    // Legacy career/RIASEC/roadmap routes must no longer be exposed on /api/v1
    expect((await req("/api/v1/assessments/riasec", { token: tokenA })).status).toBe(404);
    expect((await req("/api/v1/career-recommendations", { token: tokenA })).status).toBe(404);
    expect((await req("/api/v1/roadmap", { token: tokenA })).status).toBe(404);

    // Empty state before any sessions or targets
    const dashEmpty = await req("/api/v1/dashboard", { token: tokenA });
    expect(dashEmpty.status).toBe(200);
    expect((dashEmpty.json.data as { is_empty_state: boolean }).is_empty_state).toBe(true);
    expect(
      ((dashEmpty.json.data as { interview_stats: { total_sessions: number } }).interview_stats)
        .total_sessions
    ).toBe(0);

    const reportsEmpty = await req("/api/v1/reports", { token: tokenA });
    expect(reportsEmpty.status).toBe(200);
    expect((reportsEmpty.json.data as { total: number }).total).toBe(0);

    // Complete onboarding without career_goals or RIASEC requirement
    const onboard = await req("/api/v1/onboarding", {
      method: "PATCH",
      token: tokenA,
      body: {
        user_category: "fresh_graduate",
        experience_level: "beginner",
        education_context: "S1 Teknik Informatika",
        major: "Teknik Informatika",
        project_experience: "Membangun sistem backend dengan TypeScript dan PostgreSQL",
        highlighted_skills: ["TypeScript", "PostgreSQL", "REST API"],
        complete: true
      }
    });
    expect(onboard.status).toBe(200);
    expect(
      ((onboard.json.data as { routing: { next_step: string } }).routing).next_step
    ).toBe("dashboard");

    // Consents + invalid enum validation (must return 400, not 500)
    const grantMic = await req("/api/v1/consents", {
      method: "POST",
      token: tokenA,
      body: { consent_type: "microphone", granted: true, policy_version: "v1" }
    });
    expect(grantMic.status).toBe(201);

    const invalidRevoke = await req("/api/v1/consents/not_a_consent_type/revoke", {
      method: "POST",
      token: tokenA
    });
    expect(invalidRevoke.status).toBe(400);

    const revokeMic = await req("/api/v1/consents/microphone/revoke", {
      method: "POST",
      token: tokenA
    });
    expect(revokeMic.status).toBe(200);
  });

  it("supports dynamic user-defined interview targets (no career_catalog restriction)", async () => {
    const created = await req("/api/v1/interview-targets", {
      method: "POST",
      token: tokenA,
      body: {
        target_role: "Digital Marketing Specialist",
        company_name: "PT Nusantara Kreatif",
        job_description: "Mengelola kampanye media sosial, SEO, dan analisis konversi.",
        experience_level: "beginner",
        interview_language: "id-ID",
        interview_type: "behavioral",
        additional_context: "Fokus pada pengalaman organisasi kampus",
        is_default: true
      }
    });
    expect(created.status).toBe(201);
    targetId = (created.json.data as { target: { id: string } }).target.id;

    const listRes = await req("/api/v1/interview-targets", { token: tokenA });
    expect(listRes.status).toBe(200);
    expect((listRes.json.data as { total: number }).total).toBe(1);

    const updated = await req(`/api/v1/interview-targets/${targetId}`, {
      method: "PATCH",
      token: tokenA,
      body: { target_role: "Growth & Digital Marketing Specialist" }
    });
    expect(updated.status).toBe(200);
    expect(
      (updated.json.data as { target: { target_role: string } }).target.target_role
    ).toBe("Growth & Digital Marketing Specialist");
  });

  it("enforces AI-only adaptive interview flow, strict limits, follow-ups, idempotency, concurrency, legacy recovery, and reports", async () => {
    // 0. Static question_bank is no longer accepted for new user sessions
    const rejectedBank = await req("/api/v1/interview/sessions", {
      method: "POST",
      token: tokenA,
      body: {
        interview_target_id: targetId,
        modality: "text",
        total_questions: 3,
        question_source: "question_bank"
      }
    });
    expect(rejectedBank.status).toBe(400);

    // 1. Create session does NOT generate batch questions even if deprecated question_source is sent
    const deferredRes = await req("/api/v1/interview/sessions", {
      method: "POST",
      token: tokenA,
      body: {
        interview_target_id: targetId,
        modality: "text",
        total_questions: 3
      }
    });
    expect(deferredRes.status).toBe(201);
    const deferredData = deferredRes.json.data as {
      session: {
        id: string;
        status: string;
        target_role: string;
        company_name: string;
        interview_mode: string;
      };
      turns: unknown[];
      question_generation_status: string;
    };
    expect(deferredData.session.status).toBe("created");
    expect(deferredData.session.interview_mode).toBe("adaptive");
    expect(deferredData.question_generation_status).toBe("pending_adaptive");
    expect(deferredData.session.target_role).toBe("Growth & Digital Marketing Specialist");
    expect(deferredData.session.company_name).toBe("PT Nusantara Kreatif");
    expect(deferredData.turns).toHaveLength(0);
    deferredSessionId = deferredData.session.id;

    // Requesting next-question BEFORE starting must fail with 409 INVALID_SESSION_STATE
    const beforeStart = await req(`/api/v1/interview/sessions/${deferredSessionId}/next-question`, {
      method: "POST",
      token: tokenA
    });
    expect(beforeStart.status).toBe(409);

    // Active session check
    const activeRes = await req("/api/v1/interview/sessions/active", { token: tokenA });
    expect(activeRes.status).toBe(200);
    expect((activeRes.json.data as { session: { id: string } }).session.id).toBe(
      deferredSessionId
    );

    // Start session does NOT generate batch questions (even if request_ai_questions: true is passed)
    const started = await req(`/api/v1/interview/sessions/${deferredSessionId}/start`, {
      method: "POST",
      token: tokenA,
      body: { request_ai_questions: true }
    });
    expect(started.status).toBe(200);
    const startedData = started.json.data as {
      session: { status: string };
      turns: unknown[];
      question_generation_status: string;
    };
    expect(startedData.session.status).toBe("in_progress");
    expect(startedData.turns).toHaveLength(0);
    expect(startedData.question_generation_status).toBe("pending_adaptive");

    const addedTurn = await req(`/api/v1/interview/sessions/${deferredSessionId}/turns`, {
      method: "POST",
      token: tokenA,
      body: {
        question_text: "Ceritakan kampanye digital yang pernah kamu jalankan.",
        is_follow_up: false
      }
    });
    expect(addedTurn.status).toBe(201);

    const cancelled = await req(`/api/v1/interview/sessions/${deferredSessionId}/cancel`, {
      method: "POST",
      token: tokenA
    });
    expect(cancelled.status).toBe(200);
    expect((cancelled.json.data as { status: string }).status).toBe("cancelled");

    // Cancelled session cannot request next question
    const nextAfterCancel = await req(
      `/api/v1/interview/sessions/${deferredSessionId}/next-question`,
      { method: "POST", token: tokenA }
    );
    expect(nextAfterCancel.status).toBe(409);

    // 2. Adaptive AI session (3 max questions including follow-up)
    const aiSessRes = await req("/api/v1/interview/sessions", {
      method: "POST",
      token: tokenA,
      headers: { "Idempotency-Key": `sess-ai-${suffix}` },
      body: {
        target_role: "Backend Engineer",
        company_name: "Tech Corp",
        experience_level: "intermediate",
        interview_language: "id-ID",
        interview_type: "technical",
        modality: "voice",
        total_questions: 3
      }
    });
    expect(aiSessRes.status).toBe(201);
    const aiSessData = aiSessRes.json.data as {
      session: { id: string; status: string; interview_mode: string };
      turns: unknown[];
    };
    expect(aiSessData.session.status).toBe("created");
    expect(aiSessData.session.interview_mode).toBe("adaptive");
    expect(aiSessData.turns).toHaveLength(0);
    aiSessionId = aiSessData.session.id;

    // Start adaptive session (still 0 turns)
    const startAi = await req(`/api/v1/interview/sessions/${aiSessionId}/start`, {
      method: "POST",
      token: tokenA
    });
    expect(startAi.status).toBe(200);
    expect((startAi.json.data as { turns: unknown[] }).turns).toHaveLength(0);

    // Turn 1 via next-question + Idempotency-Key replay check
    const nqKey1 = `nq-1-${suffix}`;
    const nq1 = await req(`/api/v1/interview/sessions/${aiSessionId}/next-question`, {
      method: "POST",
      token: tokenA,
      headers: { "Idempotency-Key": nqKey1 }
    });
    expect(nq1.status).toBe(201);
    const nq1Data = nq1.json.data as {
      completed: boolean;
      question_count: number;
      max_questions: number;
      remaining_questions: number;
      turn: { id: string; turn_order: number; is_follow_up: boolean; parent_turn_id: string | null };
    };
    expect(nq1Data.completed).toBe(false);
    expect(nq1Data.question_count).toBe(1);
    expect(nq1Data.max_questions).toBe(3);
    expect(nq1Data.remaining_questions).toBe(2);
    expect(nq1Data.turn.turn_order).toBe(1);
    expect(nq1Data.turn.is_follow_up).toBe(false);
    expect(nq1Data.turn.parent_turn_id).toBeNull();
    turn1Id = nq1Data.turn.id;

    // Retry with same Idempotency-Key replays exact same turn without creating duplicate
    const nq1Replay = await req(`/api/v1/interview/sessions/${aiSessionId}/next-question`, {
      method: "POST",
      token: tokenA,
      headers: { "Idempotency-Key": nqKey1 }
    });
    expect(nq1Replay.status).toBe(200);
    const nq1ReplayData = nq1Replay.json.data as {
      idempotent_replay: boolean;
      turn: { id: string };
    };
    expect(nq1ReplayData.idempotent_replay).toBe(true);
    expect(nq1ReplayData.turn.id).toBe(turn1Id);

    // Requesting next question BEFORE turn 1 is evaluated must fail with 409
    const nqBeforeEval = await req(`/api/v1/interview/sessions/${aiSessionId}/next-question`, {
      method: "POST",
      token: tokenA,
      headers: { "Idempotency-Key": `nq-premature-${suffix}` }
    });
    expect(nqBeforeEval.status).toBe(409);
    expect((nqBeforeEval.json.error as { code: string }).code).toBe("PREVIOUS_TURN_NOT_EVALUATED");

    // Pause & resume
    expect(
      (
        await req(`/api/v1/interview/sessions/${aiSessionId}/pause`, {
          method: "POST",
          token: tokenA
        })
      ).status
    ).toBe(200);
    const resumed = await req(`/api/v1/interview/sessions/${aiSessionId}/resume`, {
      method: "POST",
      token: tokenA
    });
    expect(resumed.status).toBe(200);
    expect((resumed.json.data as { auto_open_mic: boolean }).auto_open_mic).toBe(false);

    // Turn 1: create attempt, edit transcript, submit with Idempotency-Key
    const att1 = await req(`/api/v1/interview/sessions/${aiSessionId}/turns/${turn1Id}/attempts`, {
      method: "POST",
      token: tokenA,
      body: {
        transcript_text: "Draft awal.",
        transcript_source: "voice",
        stt_confidence: 0.9
      }
    });
    expect(att1.status).toBe(201);
    attempt1Id = (att1.json.data as { id: string }).id;

    const editedText =
      "Saat mengerjakan proyek tugas akhir kampus, endpoint pendaftaran mengalami error 500 ketika beban tinggi. " +
      "Tugas saya sebagai backend engineer adalah mengidentifikasi penyebab bug dan memperbaikinya sebelum rilis. " +
      "Saya memeriksa log PostgreSQL, menambahkan composite index pada kolom pencarian, serta menambahkan validasi Zod. " +
      "Hasilnya waktu respons turun drastis dan seluruh pengujian berjalan stabil tanpa error.";

    const editRes = await req(`/api/v1/interview/attempts/${attempt1Id}/transcript`, {
      method: "PATCH",
      token: tokenA,
      body: { transcript_text: editedText }
    });
    expect(editRes.status).toBe(200);
    expect((editRes.json.data as { transcript_edited: boolean }).transcript_edited).toBe(true);

    const idemKey = `eval-1-${suffix}`;
    const eval1 = await req(`/api/v1/interview/attempts/${attempt1Id}/submit`, {
      method: "POST",
      token: tokenA,
      headers: { "Idempotency-Key": idemKey }
    });
    expect(eval1.status).toBe(201);
    const eval1Data = (
      eval1.json.data as {
        evaluation: { status: string; overall_score: number | null; evidence_quotes: unknown[] };
      }
    ).evaluation;
    expect(eval1Data.status).toBe("SUFFICIENT");
    expect(eval1Data.overall_score).toBe(84);
    expect(eval1Data.evidence_quotes.length).toBeGreaterThanOrEqual(3);

    // Duplicate submit with same key -> replay
    const replay = await req(`/api/v1/interview/attempts/${attempt1Id}/submit`, {
      method: "POST",
      token: tokenA,
      headers: { "Idempotency-Key": idemKey }
    });
    expect(replay.status).toBe(200);
    expect((replay.json.data as { idempotent_replay: boolean }).idempotent_replay).toBe(true);

    // Turn 2 via next-question (AI returns a follow-up referencing turn1Id)
    const nq2 = await req(`/api/v1/interview/sessions/${aiSessionId}/next-question`, {
      method: "POST",
      token: tokenA,
      headers: { "Idempotency-Key": `nq-2-${suffix}` }
    });
    expect(nq2.status).toBe(201);
    const nq2Data = nq2.json.data as {
      question_count: number;
      remaining_questions: number;
      turn: { id: string; turn_order: number; is_follow_up: boolean; parent_turn_id: string | null };
    };
    expect(nq2Data.question_count).toBe(2);
    expect(nq2Data.remaining_questions).toBe(1);
    expect(nq2Data.turn.turn_order).toBe(2);
    expect(nq2Data.turn.is_follow_up).toBe(true);
    expect(nq2Data.turn.parent_turn_id).toBe(turn1Id);
    turn2Id = nq2Data.turn.id;

    // Turn 2: Fake quote rejected; no score fabricated
    const att2 = await req(`/api/v1/interview/sessions/${aiSessionId}/turns/${turn2Id}/attempts`, {
      method: "POST",
      token: tokenA,
      body: {
        transcript_text:
          "[[MOCK_FAKE_QUOTE]] Saya membantu tim menyelesaikan proyek tepat waktu.",
        transcript_source: "text"
      }
    });
    const att2Id = (att2.json.data as { id: string }).id;
    const eval2 = await req(`/api/v1/interview/attempts/${att2Id}/submit`, {
      method: "POST",
      token: tokenA,
      headers: { "Idempotency-Key": `eval-2-${suffix}` }
    });
    expect(eval2.status).toBe(201);
    const eval2Data = (
      eval2.json.data as {
        evaluation: { status: string; overall_score: number | null; rejected_evidence_count: number };
      }
    ).evaluation;
    expect(eval2Data.status).toBe("INSUFFICIENT_EVIDENCE");
    expect(eval2Data.overall_score).toBeNull();
    expect(eval2Data.rejected_evidence_count).toBeGreaterThan(0);

    // Turn 3 via next-question (reaches total_questions = 3 including follow-up)
    const nq3 = await req(`/api/v1/interview/sessions/${aiSessionId}/next-question`, {
      method: "POST",
      token: tokenA,
      headers: { "Idempotency-Key": `nq-3-${suffix}` }
    });
    expect(nq3.status).toBe(201);
    const nq3Data = nq3.json.data as {
      question_count: number;
      remaining_questions: number;
      turn: { id: string; turn_order: number };
    };
    expect(nq3Data.question_count).toBe(3);
    expect(nq3Data.remaining_questions).toBe(0);
    expect(nq3Data.turn.turn_order).toBe(3);
    turn3Id = nq3Data.turn.id;

    // Attempting next-question beyond max_questions returns completed: true (no 4th turn created)
    const nqOverflow = await req(`/api/v1/interview/sessions/${aiSessionId}/next-question`, {
      method: "POST",
      token: tokenA,
      headers: { "Idempotency-Key": `nq-overflow-${suffix}` }
    });
    expect(nqOverflow.status).toBe(200);
    const overflowData = nqOverflow.json.data as {
      completed: boolean;
      reason: string;
      turn: unknown;
      question_count: number;
    };
    expect(overflowData.completed).toBe(true);
    expect(overflowData.reason).toBe("MAX_QUESTIONS_REACHED");
    expect(overflowData.turn).toBeNull();
    expect(overflowData.question_count).toBe(3);

    // Turn 3: Invalid AI response -> 502 AND turn status restored to "pending" (not stuck in "evaluating")
    const att3 = await req(`/api/v1/interview/sessions/${aiSessionId}/turns/${turn3Id}/attempts`, {
      method: "POST",
      token: tokenA,
      body: {
        transcript_text:
          "[[MOCK_INVALID_RESPONSE]] Jawaban ini menguji pemulihan status turn saat AI gagal.",
        transcript_source: "text"
      }
    });
    const att3Id = (att3.json.data as { id: string }).id;
    const failedEval = await req(`/api/v1/interview/attempts/${att3Id}/submit`, {
      method: "POST",
      token: tokenA,
      headers: { "Idempotency-Key": `eval-3-fail-${suffix}` }
    });
    expect(failedEval.status).toBe(502);

    const sessionCheck = await req(`/api/v1/interview/sessions/${aiSessionId}`, { token: tokenA });
    const turn3State = (
      sessionCheck.json.data as { turns: Array<{ id: string; status: string }> }
    ).turns.find((t) => t.id === turn3Id);
    expect(turn3State?.status).toBe("pending");

    // Complete session + request AI session report
    const completed = await req(`/api/v1/interview/sessions/${aiSessionId}/complete`, {
      method: "POST",
      token: tokenA
    });
    expect(completed.status).toBe(200);
    expect((completed.json.data as { session: { status: string } }).session.status).toBe(
      "completed"
    );

    // Completed session cannot request next question
    const nextAfterComplete = await req(
      `/api/v1/interview/sessions/${aiSessionId}/next-question`,
      { method: "POST", token: tokenA }
    );
    expect(nextAfterComplete.status).toBe(409);

    const genReport = await req(`/api/v1/interview/sessions/${aiSessionId}/evaluate`, {
      method: "POST",
      token: tokenA
    });
    expect(genReport.status).toBe(200);
    expect((genReport.json.data as { status: string; overall_score: number }).overall_score).toBe(
      82.5
    );

    const reportsList = await req("/api/v1/reports", { token: tokenA });
    expect(reportsList.status).toBe(200);
    expect((reportsList.json.data as { total: number }).total).toBe(2);

    const reportDetail = await req(`/api/v1/reports/${aiSessionId}`, { token: tokenA });
    expect(reportDetail.status).toBe(200);
    expect(
      (reportDetail.json.data as { summary: { overall_score: number } }).summary.overall_score
    ).toBe(82.5);
    const reportTurns = (
      reportDetail.json.data as {
        turns: Array<{ turn_id: string; is_follow_up: boolean; parent_turn_id: string | null }>;
      }
    ).turns;
    expect(reportTurns.find((t) => t.turn_id === turn2Id)?.is_follow_up).toBe(true);
    expect(reportTurns.find((t) => t.turn_id === turn2Id)?.parent_turn_id).toBe(turn1Id);

    // 3. Concurrency protection: two simultaneous next-question requests never create duplicate turns
    const concSess = await req("/api/v1/interview/sessions", {
      method: "POST",
      token: tokenA,
      body: {
        target_role: "QA Engineer",
        additional_context: "[[MOCK_NEXT_Q_SLOW]]",
        modality: "text",
        total_questions: 2,
        auto_start: true
      }
    });
    expect(concSess.status).toBe(201);
    const concSessId = (concSess.json.data as { session: { id: string } }).session.id;

    const [c1, c2] = await Promise.all([
      req(`/api/v1/interview/sessions/${concSessId}/next-question`, {
        method: "POST",
        token: tokenA,
        headers: { "Idempotency-Key": `conc-1-${suffix}` }
      }),
      req(`/api/v1/interview/sessions/${concSessId}/next-question`, {
        method: "POST",
        token: tokenA,
        headers: { "Idempotency-Key": `conc-2-${suffix}` }
      })
    ]);
    const concStatuses = [c1.status, c2.status].sort();
    expect(concStatuses).toEqual([201, 409]);

    const concHistory = await req(`/api/v1/interview/sessions/${concSessId}/turns`, {
      token: tokenA
    });
    expect((concHistory.json.data as { turns: unknown[] }).turns).toHaveLength(1);

    // 4. AI service unavailable never creates a static fallback question
    const failSess = await req("/api/v1/interview/sessions", {
      method: "POST",
      token: tokenA,
      body: {
        target_role: "Product Manager",
        additional_context: "[[MOCK_NEXT_Q_UNREACHABLE]]",
        modality: "text",
        total_questions: 2,
        auto_start: true
      }
    });
    const failSessId = (failSess.json.data as { session: { id: string } }).session.id;
    const failNq = await req(`/api/v1/interview/sessions/${failSessId}/next-question`, {
      method: "POST",
      token: tokenA
    });
    expect(failNq.status).toBe(503);
    const failTurns = await req(`/api/v1/interview/sessions/${failSessId}/turns`, { token: tokenA });
    expect((failTurns.json.data as { turns: unknown[] }).turns).toHaveLength(0);

    // 5. Invalid parent_turn_id from AI is rejected with 502 and nothing is stored
    const badParentSess = await req("/api/v1/interview/sessions", {
      method: "POST",
      token: tokenA,
      body: {
        target_role: "Data Analyst",
        additional_context: "[[MOCK_NEXT_Q_BAD_PARENT]]",
        modality: "text",
        total_questions: 2,
        auto_start: true
      }
    });
    const badParentSessId = (badParentSess.json.data as { session: { id: string } }).session.id;
    const badParentNq = await req(`/api/v1/interview/sessions/${badParentSessId}/next-question`, {
      method: "POST",
      token: tokenA
    });
    expect(badParentNq.status).toBe(502);

    // 6. Legacy batch session recovery remains intact
    const meA = await req("/api/v1/me", { token: tokenA });
    const userAId = (meA.json.data as { id: string }).id;
    const [legacySession] = await db
      .insert(interviewSessions)
      .values({
        userId: userAId,
        targetRole: "Legacy Software Engineer",
        experienceLevel: "beginner",
        interviewType: "general",
        locale: "id-ID",
        modality: "text",
        totalQuestions: 2,
        personalizationSnapshotJson: {},
        status: "in_progress",
        startedAt: new Date()
      })
      .returning();
    await db.insert(interviewTurns).values([
      {
        sessionId: legacySession!.id,
        turnOrder: 1,
        questionText: "Legacy Q1",
        status: "pending"
      },
      {
        sessionId: legacySession!.id,
        turnOrder: 2,
        questionText: "Legacy Q2",
        status: "pending"
      }
    ]);
    const legacyDetail = await req(`/api/v1/interview/sessions/${legacySession!.id}`, {
      token: tokenA
    });
    expect(legacyDetail.status).toBe(200);
    const legacyData = legacyDetail.json.data as {
      session: { interview_mode: string };
      turns: unknown[];
    };
    expect(legacyData.session.interview_mode).toBe("legacy_batch");
    expect(legacyData.turns).toHaveLength(2);

    const legacyStart = await req(`/api/v1/interview/sessions/${legacySession!.id}/start`, {
      method: "POST",
      token: tokenA
    });
    expect(legacyStart.status).toBe(200);
    expect((legacyStart.json.data as { turns: unknown[] }).turns).toHaveLength(2);

    // Clean up extra test sessions so subsequent assertions keep exact counts
    for (const sid of [concSessId, failSessId, badParentSessId, legacySession!.id]) {
      await req(`/api/v1/interview/sessions/${sid}`, { method: "DELETE", token: tokenA });
    }
  });

  it("keeps legacy learning unit endpoints compatible", async () => {
    const createUnit = await req("/api/v1/admin/learning/units", {
      method: "POST",
      token: tokenAdmin,
      body: {
        slug: `star-method-${suffix}`,
        title: "Menguasai Metode STAR",
        description: "Panduan praktis menjawab pertanyaan perilaku.",
        category: "star_method",
        level: "all",
        locale: "id-ID",
        order_index: 1,
        estimated_minutes: 15
      }
    });
    expect(createUnit.status).toBe(201);
    unitId = (createUnit.json.data as { unit: { id: string } }).unit.id;

    const createLesson = await req(`/api/v1/admin/learning/units/${unitId}/lessons`, {
      method: "POST",
      token: tokenAdmin,
      body: {
        slug: `lesson-star-1-${suffix}`,
        title: "Struktur Situation, Task, Action, Result",
        summary: "Membedakan Action dan Result secara konkret.",
        content_markdown: "# Metode STAR\nJelaskan situasi, tugas, aksi spesifik, dan hasil.",
        order_index: 1,
        estimated_minutes: 10
      }
    });
    expect(createLesson.status).toBe(201);
    lessonId = (createLesson.json.data as { lesson: { id: string } }).lesson.id;

    const listUnits = await req("/api/v1/learning/units", { token: tokenA });
    expect(listUnits.status).toBe(200);
    expect((listUnits.json.data as { units: unknown[] }).units.length).toBeGreaterThanOrEqual(1);

    const completeLesson = await req(`/api/v1/learning/lessons/${lessonId}/progress`, {
      method: "PATCH",
      token: tokenA,
      body: { is_completed: true, progress_percent: 100 }
    });
    expect(completeLesson.status).toBe(200);
    expect((completeLesson.json.data as { is_completed: boolean }).is_completed).toBe(true);

    const legacyLesson = await req(`/api/v1/learning/lessons/${lessonId}`, { token: tokenA });
    expect(legacyLesson.status).toBe(200);
    expect((legacyLesson.json.data as { user_progress: { is_completed: boolean } }).user_progress.is_completed).toBe(
      true
    );
  });

  it("delivers the versioned learning path with grading, retries, locking, resume, and progress", async () => {
    type Json = Record<string, any>;
    const firstLesson = LEARNING_LESSONS[0]!;
    const secondLesson = LEARNING_LESSONS[1]!;
    const lastLesson = LEARNING_LESSONS[LEARNING_LESSONS.length - 1]!;
    const correctResponse = (activity: Activity): Json => {
      switch (activity.type) {
        case "choose_best":
          return { option_id: activity.correctOptionId };
        case "spot_mistake":
          return { option_ids: [...activity.correctOptionIds] };
        case "build_answer":
          return { order: [...activity.correctOrder] };
        case "compare_answers":
          return { option_id: activity.betterOptionId };
        case "what_would_you_say":
        case "scenario_challenge": {
          const best = [...activity.options].sort((a, b) => b.score - a.score)[0]!;
          return { option_id: best.id };
        }
        case "independent_practice":
          return { text: "Latihan mandiri saya tulis lengkap. ".repeat(8) };
        case "reflection": {
          const answers: Record<string, string> = {};
          for (const question of activity.questions) {
            answers[question.key] = "Refleksi saya tulis dengan jujur dan cukup panjang. ".repeat(3);
          }
          return { answers };
        }
      }
    };

    // 1. Initial path is honest: world 1 lesson 1 unlocked, everything else locked.
    const pathRes = await req("/api/v1/learning/path", { token: tokenA });
    expect(pathRes.status).toBe(200);
    const pathData = pathRes.json.data as Json;
    expect(pathData.summary.total_worlds).toBe(10);
    expect(pathData.summary.total_lessons).toBe(LEARNING_LESSONS.length);
    expect(pathData.summary.total_activities).toBeGreaterThanOrEqual(135);
    expect(pathData.summary.completed_lessons).toBe(0);
    expect(pathData.summary.progress_percent).toBe(0);
    expect(pathData.summary.next_lesson_key).toBe(firstLesson.key);
    expect(pathData.worlds).toHaveLength(10);
    expect(pathData.worlds[0].status).toBe("available");
    expect(pathData.worlds[0].lessons[0].unlocked).toBe(true);
    expect(pathData.worlds[0].lessons[0].status).toBe("available");
    expect(pathData.worlds[0].lessons[1].unlocked).toBe(false);
    expect(pathData.worlds[0].lessons[1].status).toBe("locked");
    expect(pathData.worlds[1].status).toBe("locked");
    expect(pathData.continue.mode).toBe("start");
    expect(pathData.continue.lesson_key).toBe(firstLesson.key);

    // 2. Locked lesson detail and run start are rejected by the BE.
    const lockedDetail = await req(`/api/v1/learning/lessons/${secondLesson.key}`, {
      token: tokenA
    });
    expect(lockedDetail.status).toBe(409);
    expect((lockedDetail.json.error as Json).code).toBe("LESSON_LOCKED");
    expect((lockedDetail.json.error as Json).details.required_lesson_key).toBe(firstLesson.key);
    const lockedStart = await req(`/api/v1/learning/lessons/${secondLesson.key}/runs`, {
      method: "POST",
      token: tokenA
    });
    expect(lockedStart.status).toBe(409);
    expect((lockedStart.json.error as Json).code).toBe("LESSON_LOCKED");

    // 3. Lesson content is sanitized before submission.
    const lessonRes = await req(`/api/v1/learning/lessons/${firstLesson.key}`, {
      token: tokenA
    });
    expect(lessonRes.status).toBe(200);
    const lessonData = lessonRes.json.data as Json;
    expect(lessonData.lesson.key).toBe(firstLesson.key);
    expect(lessonData.lesson.activities).toHaveLength(firstLesson.activities.length);
    expect(lessonData.lesson.activities[0].options[0].feedback).toBeUndefined();
    expect(lessonData.lesson.activities[0].correctOptionId).toBeUndefined();
    expect(lessonData.lesson.activities[0].explanation).toBeUndefined();
    const lessonRaw = JSON.stringify(lessonData);
    for (const forbidden of [
      "correctOptionId",
      "correctOptionIds",
      "correctOrder",
      "betterOptionId",
      "modelAnswer",
      "\"feedback\""
    ]) {
      expect(lessonRaw).not.toContain(forbidden);
    }

    // 4. Starting a run creates it; starting again resumes the same in-progress run.
    const startRes = await req(`/api/v1/learning/lessons/${firstLesson.key}/runs`, {
      method: "POST",
      token: tokenA
    });
    expect(startRes.status).toBe(201);
    const started = startRes.json.data as Json;
    expect(started.resumed).toBe(false);
    const runId = started.run.id as string;
    expect(started.run.status).toBe("in_progress");
    expect(started.run.run_number).toBe(1);

    const resumeRes = await req(`/api/v1/learning/lessons/${firstLesson.key}/runs`, {
      method: "POST",
      token: tokenA
    });
    expect(resumeRes.status).toBe(200);
    expect((resumeRes.json.data as Json).resumed).toBe(true);
    expect((resumeRes.json.data as Json).run.id).toBe(runId);

    // 5. Cross-account isolation: user B cannot read or submit to user A's run.
    expect((await req(`/api/v1/learning/runs/${runId}`, { token: tokenB })).status).toBe(404);
    expect(
      (
        await req(`/api/v1/learning/runs/${runId}/activities/${firstLesson.activities[0]!.key}/submit`, {
          method: "POST",
          token: tokenB,
          body: { response: correctResponse(firstLesson.activities[0]!) }
        })
      ).status
    ).toBe(404);
    expect(
      (await req(`/api/v1/learning/runs/${runId}/result`, { token: tokenB })).status
    ).toBe(404);
    const pathB = await req("/api/v1/learning/path", { token: tokenB });
    expect((pathB.json.data as Json).summary.completed_lessons).toBe(0);

    // 6. Wrong answer gets specific feedback after submit; retrying keeps attempt history.
    const activity1 = firstLesson.activities[0]!;
    expect(activity1.type).toBe("choose_best");
    const wrongOptionId =
      activity1.type === "choose_best"
        ? activity1.options.find((option) => option.id !== activity1.correctOptionId)!.id
        : "";
    const wrongSubmit = await req(
      `/api/v1/learning/runs/${runId}/activities/${activity1.key}/submit`,
      {
        method: "POST",
        token: tokenA,
        body: { response: { option_id: wrongOptionId } }
      }
    );
    expect(wrongSubmit.status).toBe(201);
    const wrongData = wrongSubmit.json.data as Json;
    expect(wrongData.attempt.score).toBe(0);
    expect(wrongData.attempt.is_correct).toBe(false);
    expect(wrongData.attempt.attempt_number).toBe(1);
    expect(wrongData.attempt.result.correct_option_id).toBe(
      activity1.type === "choose_best" ? activity1.correctOptionId : ""
    );
    expect(typeof wrongData.attempt.result.options[0].feedback).toBe("string");
    expect(wrongData.progress.completed_activities).toBe(1);
    expect(wrongData.progress.ready_to_complete).toBe(false);

    const invalidSubmit = await req(
      `/api/v1/learning/runs/${runId}/activities/${activity1.key}/submit`,
      {
        method: "POST",
        token: tokenA,
        body: { response: { option_id: "opsi-tidak-ada" } }
      }
    );
    expect(invalidSubmit.status).toBe(400);

    const retrySubmit = await req(
      `/api/v1/learning/runs/${runId}/activities/${activity1.key}/submit`,
      {
        method: "POST",
        token: tokenA,
        body: { response: correctResponse(activity1) }
      }
    );
    expect(retrySubmit.status).toBe(201);
    const retryData = retrySubmit.json.data as Json;
    expect(retryData.attempt.attempt_number).toBe(2);
    expect(retryData.attempt.score).toBe(100);
    expect(retryData.attempt.is_correct).toBe(true);
    expect(retryData.progress.completed_activities).toBe(1);

    // 7. Idempotency-Key replays the same attempt without duplicating attempts.
    const activity2 = firstLesson.activities[1]!;
    const idemKey = `learning-test-${suffix}-a2`;
    const firstA2 = await req(
      `/api/v1/learning/runs/${runId}/activities/${activity2.key}/submit`,
      {
        method: "POST",
        token: tokenA,
        headers: { "Idempotency-Key": idemKey },
        body: { response: correctResponse(activity2) }
      }
    );
    expect(firstA2.status).toBe(201);
    const firstA2Data = firstA2.json.data as Json;
    expect(firstA2Data.attempt.score).toBe(100);
    expect(firstA2Data.attempt.attempt_number).toBe(1);
    const replayA2 = await req(
      `/api/v1/learning/runs/${runId}/activities/${activity2.key}/submit`,
      {
        method: "POST",
        token: tokenA,
        headers: { "Idempotency-Key": idemKey },
        body: { response: correctResponse(activity2) }
      }
    );
    expect(replayA2.status).toBe(200);
    const replayData = replayA2.json.data as Json;
    expect(replayData.replay).toBe(true);
    expect(replayData.attempt.id).toBe(firstA2Data.attempt.id);
    expect(replayData.attempt.attempt_number).toBe(1);

    // Mismatched header/body idempotency key is rejected.
    const mismatchKey = await req(
      `/api/v1/learning/runs/${runId}/activities/${activity2.key}/submit`,
      {
        method: "POST",
        token: tokenA,
        headers: { "Idempotency-Key": `${idemKey}-other` },
        body: { response: correctResponse(activity2), idempotency_key: `${idemKey}-body` }
      }
    );
    expect(mismatchKey.status).toBe(400);

    // 8. Completing before all activities is rejected.
    const earlyComplete = await req(`/api/v1/learning/runs/${runId}/complete`, {
      method: "POST",
      token: tokenA
    });
    expect(earlyComplete.status).toBe(409);
    expect((earlyComplete.json.error as Json).code).toBe("ACTIVITIES_INCOMPLETE");

    // 9. Subjective reflection is stored without fake score or AI grading claim.
    const activity3 = firstLesson.activities[2]!;
    const shortReflection = await req(
      `/api/v1/learning/runs/${runId}/activities/${activity3.key}/submit`,
      {
        method: "POST",
        token: tokenA,
        body: { response: { answers: {} } }
      }
    );
    expect(shortReflection.status).toBe(400);
    const reflectionSubmit = await req(
      `/api/v1/learning/runs/${runId}/activities/${activity3.key}/submit`,
      {
        method: "POST",
        token: tokenA,
        body: { response: correctResponse(activity3) }
      }
    );
    expect(reflectionSubmit.status).toBe(201);
    const reflectionData = reflectionSubmit.json.data as Json;
    expect(reflectionData.attempt.score).toBeNull();
    expect(reflectionData.attempt.is_correct).toBeNull();
    expect(reflectionData.attempt.result.scored).toBe(false);
    expect(reflectionData.attempt.result.grading).toBe("not_scored");
    expect(reflectionData.progress.ready_to_complete).toBe(true);
    expect(reflectionData.score.scored_activities).toBe(2);
    expect(reflectionData.score.unscored_activities).toBe(1);

    // 10. Run detail reflects state; completing is idempotent.
    const runDetail = await req(`/api/v1/learning/runs/${runId}`, { token: tokenA });
    expect(runDetail.status).toBe(200);
    const runDetailData = runDetail.json.data as Json;
    const stateA1 = runDetailData.activity_states.find(
      (state: Json) => state.activity_key === activity1.key
    );
    expect(stateA1.attempt_count).toBe(2);
    expect(stateA1.latest_attempt.score).toBe(100);
    const stateA2 = runDetailData.activity_states.find(
      (state: Json) => state.activity_key === activity2.key
    );
    expect(stateA2.attempt_count).toBe(1);

    const completeRes = await req(`/api/v1/learning/runs/${runId}/complete`, {
      method: "POST",
      token: tokenA
    });
    expect(completeRes.status).toBe(200);
    const completeData = completeRes.json.data as Json;
    expect(completeData.already_completed).toBe(false);
    expect(completeData.run.status).toBe("completed");
    expect(typeof completeData.run.completed_at).toBe("string");
    expect(completeData.result.score.earned).toBe(200);
    expect(completeData.result.score.max).toBe(200);
    expect(completeData.result.score.percent).toBe(100);
    expect(completeData.result.next_lesson_key).toBe(secondLesson.key);
    expect(completeData.result.activity_summary.total).toBe(firstLesson.activities.length);

    const completeAgain = await req(`/api/v1/learning/runs/${runId}/complete`, {
      method: "POST",
      token: tokenA
    });
    expect(completeAgain.status).toBe(200);
    expect((completeAgain.json.data as Json).already_completed).toBe(true);

    const submitAfterComplete = await req(
      `/api/v1/learning/runs/${runId}/activities/${activity1.key}/submit`,
      {
        method: "POST",
        token: tokenA,
        body: { response: correctResponse(activity1) }
      }
    );
    expect(submitAfterComplete.status).toBe(409);
    expect((submitAfterComplete.json.error as Json).code).toBe("RUN_COMPLETED");

    // 11. Result endpoints work for the owner and don't leak to other users.
    const resultRes = await req(`/api/v1/learning/runs/${runId}/result`, { token: tokenA });
    expect(resultRes.status).toBe(200);
    expect((resultRes.json.data as Json).run_id).toBe(runId);
    const lessonResultRes = await req(
      `/api/v1/learning/lessons/${firstLesson.key}/result`,
      { token: tokenA }
    );
    expect(lessonResultRes.status).toBe(200);
    expect((lessonResultRes.json.data as Json).run_id).toBe(runId);
    expect(
      (
        await req(`/api/v1/learning/lessons/${firstLesson.key}/result`, { token: tokenB })
      ).status
    ).toBe(404);
    expect(
      (
        await req(`/api/v1/learning/lessons/${lastLesson.key}/result`, { token: tokenA })
      ).status
    ).toBe(404);

    // 12. After completion the next lesson unlocks and continue points to it.
    const pathAfter = (await req("/api/v1/learning/path", { token: tokenA })).json
      .data as Json;
    expect(pathAfter.summary.completed_lessons).toBe(1);
    expect(pathAfter.summary.progress_percent).toBe(Math.round((1 / LEARNING_LESSONS.length) * 100));
    expect(pathAfter.summary.next_lesson_key).toBe(secondLesson.key);
    expect(pathAfter.worlds[0].lessons[1].unlocked).toBe(true);
    expect(pathAfter.worlds[0].lessons[1].status).toBe("available");
    expect(pathAfter.worlds[0].progress_percent).toBe(
      Math.round((1 / pathAfter.worlds[0].total_lessons) * 100)
    );
    expect(pathAfter.continue.mode).toBe("start");
    expect(pathAfter.continue.lesson_key).toBe(secondLesson.key);

    const worldRes = await req(`/api/v1/learning/worlds/${firstLesson.worldKey}`, {
      token: tokenA
    });
    expect(worldRes.status).toBe(200);
    expect((worldRes.json.data as Json).lessons[0].completed).toBe(true);
    expect((worldRes.json.data as Json).lessons[1].unlocked).toBe(true);

    // 13. Dashboard/progress summary reflects real learning progress.
    const progressRes = await req("/api/v1/progress", { token: tokenA });
    expect(progressRes.status).toBe(200);
    const progData = progressRes.json.data as Json;
    expect(progData.interview_stats.total_sessions).toBe(2);
    expect(progData.interview_stats.completed_sessions).toBe(1);
    expect(progData.learning_stats.total_worlds).toBe(10);
    expect(progData.learning_stats.total_lessons).toBe(LEARNING_LESSONS.length);
    expect(progData.learning_stats.lessons_completed).toBe(1);
    expect(progData.learning_stats.lessons_in_progress).toBe(0);
    expect(progData.learning_stats.progress_percent).toBe(
      Math.round((1 / LEARNING_LESSONS.length) * 100)
    );
    expect(progData.learning_stats.total_runs).toBe(1);
    expect(progData.learning_continue.mode).toBe("start");
    expect(progData.learning_continue.lesson_key).toBe(secondLesson.key);
    expect(progData.recent_learning_activity.length).toBe(4);
    expect(progData.recent_learning_activity[0].lesson_key).toBe(firstLesson.key);
    expect(progData.is_empty_state).toBe(false);

    const dashboardRes = await req("/api/v1/dashboard", { token: tokenA });
    expect(dashboardRes.status).toBe(200);
    expect((dashboardRes.json.data as Json).learning_stats.lessons_completed).toBe(1);

    const learningProgressRes = await req("/api/v1/learning/progress", { token: tokenA });
    expect(learningProgressRes.status).toBe(200);
    const lp = learningProgressRes.json.data as Json;
    expect(lp.lessons.total_available).toBe(LEARNING_LESSONS.length);
    expect(lp.lessons.completed).toBe(1);
    expect(lp.activities.total_available).toBeGreaterThanOrEqual(135);
    expect(lp.worlds.total_available).toBe(10);
    expect(lp.continue.lesson_key).toBe(secondLesson.key);
    expect(typeof lp.resources.total_available).toBe("number");

    // 14. Repeating a completed lesson creates a new run and preserves old history.
    const repeatRes = await req(`/api/v1/learning/lessons/${firstLesson.key}/runs`, {
      method: "POST",
      token: tokenA
    });
    expect(repeatRes.status).toBe(201);
    const repeatData = repeatRes.json.data as Json;
    expect(repeatData.resumed).toBe(false);
    const repeatRunId = repeatData.run.id as string;
    expect(repeatRunId).not.toBe(runId);
    expect(repeatData.run.run_number).toBe(2);
    expect(repeatData.run.is_repeat).toBe(true);

    const oldResult = await req(
      `/api/v1/learning/lessons/${firstLesson.key}/result?run_id=${runId}`,
      { token: tokenA }
    );
    expect(oldResult.status).toBe(200);
    expect((oldResult.json.data as Json).run_id).toBe(runId);
    expect((oldResult.json.data as Json).score.percent).toBe(100);
    const newRunResult = await req(`/api/v1/learning/runs/${repeatRunId}/result`, {
      token: tokenA
    });
    expect(newRunResult.status).toBe(409);
    expect((newRunResult.json.error as Json).code).toBe("RUN_NOT_COMPLETED");

    const historyRes = await req("/api/v1/learning/history", { token: tokenA });
    expect(historyRes.status).toBe(200);
    const history = historyRes.json.data as Json;
    expect(history.total).toBe(2);
    const lessonRuns = history.runs.filter((run: Json) => run.lesson_key === firstLesson.key);
    expect(lessonRuns).toHaveLength(2);
    expect(lessonRuns.map((run: Json) => run.run_number).sort()).toEqual([1, 2]);
    const completedHistory = lessonRuns.find((run: Json) => run.run_number === 1);
    expect(completedHistory.status).toBe("completed");
    expect(completedHistory.attempt_count).toBe(4);

    // Resume now points to the in-progress repeat run.
    const continueRes = await req("/api/v1/learning/continue", { token: tokenA });
    expect(continueRes.status).toBe(200);
    const continueData = continueRes.json.data as Json;
    expect(continueData.continue.mode).toBe("resume");
    expect(continueData.continue.run_id).toBe(repeatRunId);
    expect(continueData.continue.lesson_key).toBe(firstLesson.key);
    expect(continueData.continue.next_activity_key).toBe(activity1.key);

    // Completing the repeat run does not remove the previous run.
    const repeatDetail = await req(`/api/v1/learning/runs/${repeatRunId}`, { token: tokenA });
    expect(repeatDetail.status).toBe(200);
    expect((repeatDetail.json.data as Json).progress.completed_activities).toBe(0);
    for (const activity of firstLesson.activities) {
      const res = await req(
        `/api/v1/learning/runs/${repeatRunId}/activities/${activity.key}/submit`,
        { method: "POST", token: tokenA, body: { response: correctResponse(activity) } }
      );
      expect(res.status).toBe(201);
    }
    const repeatComplete = await req(`/api/v1/learning/runs/${repeatRunId}/complete`, {
      method: "POST",
      token: tokenA
    });
    expect(repeatComplete.status).toBe(200);
    const historyAfter = (await req("/api/v1/learning/history", { token: tokenA })).json
      .data as Json;
    expect(historyAfter.runs.filter((run: Json) => run.lesson_key === firstLesson.key)).toHaveLength(
      2
    );
    const pathFinal = (await req("/api/v1/learning/path", { token: tokenA })).json.data as Json;
    expect(pathFinal.summary.completed_lessons).toBe(1);
    expect(pathFinal.continue.mode).toBe("start");
    expect(pathFinal.continue.lesson_key).toBe(secondLesson.key);

    // Objective lesson types remain covered across the whole package.
    expect(
      LEARNING_LESSONS.flatMap((lesson) => lesson.activities).some((activity) =>
        isObjectiveActivity(activity.type)
      )
    ).toBe(true);
  });

  it("enforces cross-account isolation, privacy export, delete session, and delete account", async () => {
    // User B MUST NOT read/modify User A's targets, sessions, or reports
    expect((await req(`/api/v1/interview-targets/${targetId}`, { token: tokenB })).status).toBe(404);
    expect((await req(`/api/v1/interview/sessions/${aiSessionId}`, { token: tokenB })).status).toBe(
      404
    );
    expect(
      (
        await req(`/api/v1/interview/sessions/${aiSessionId}/next-question`, {
          method: "POST",
          token: tokenB
        })
      ).status
    ).toBe(404);
    expect((await req(`/api/v1/reports/${aiSessionId}`, { token: tokenB })).status).toBe(404);

    // Privacy info & export
    const privInfo = await req("/api/v1/privacy", { token: tokenA });
    expect(privInfo.status).toBe(200);

    const exported = await req("/api/v1/privacy/export", { token: tokenA });
    expect(exported.status).toBe(200);
    const exportData = exported.json.data as {
      interview_targets: unknown[];
      interview_sessions: unknown[];
      interview_reports: unknown[];
      learning_lesson_runs: Array<{ userId: string }>;
      learning_activity_attempts: Array<{ userId: string }>;
      lesson_progress: unknown[];
    };
    expect(exportData.interview_targets).toHaveLength(1);
    expect(exportData.interview_sessions).toHaveLength(2);
    expect(exportData.interview_reports).toHaveLength(1);
    expect(exportData.lesson_progress).toHaveLength(1);
    expect(exportData.learning_lesson_runs).toHaveLength(2);
    expect(exportData.learning_activity_attempts).toHaveLength(7);

    // Delete single session
    expect(
      (
        await req(`/api/v1/interview/sessions/${deferredSessionId}`, {
          method: "DELETE",
          token: tokenA
        })
      ).status
    ).toBe(200);
    expect(
      (await req(`/api/v1/interview/sessions/${deferredSessionId}`, { token: tokenA })).status
    ).toBe(404);

    // Clean up test accounts
    expect((await req("/api/v1/account", { method: "DELETE", token: tokenA })).status).toBe(200);
    expect((await req("/api/v1/account", { method: "DELETE", token: tokenB })).status).toBe(200);
    expect((await req("/api/v1/account", { method: "DELETE", token: tokenAdmin })).status).toBe(
      200
    );
    expect((await req("/api/v1/me", { token: tokenA })).status).toBe(401);
  });
});
