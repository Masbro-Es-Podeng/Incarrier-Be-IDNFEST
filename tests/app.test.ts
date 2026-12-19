import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import app from "../src/app.js";
import { db } from "../src/db/client.js";
import { user as userTable } from "../src/db/schema/auth.js";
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

  it("creates and runs interview sessions without seeder dependencies, including AI questions, evaluation, and reports", async () => {
    // 1. Deferred session works even with empty question_bank
    const deferredRes = await req("/api/v1/interview/sessions", {
      method: "POST",
      token: tokenA,
      body: {
        interview_target_id: targetId,
        modality: "text",
        total_questions: 3,
        question_source: "deferred"
      }
    });
    expect(deferredRes.status).toBe(201);
    const deferredData = deferredRes.json.data as {
      session: { id: string; status: string; target_role: string; company_name: string };
      turns: unknown[];
    };
    expect(deferredData.session.status).toBe("created");
    expect(deferredData.session.target_role).toBe("Growth & Digital Marketing Specialist");
    expect(deferredData.session.company_name).toBe("PT Nusantara Kreatif");
    expect(deferredData.turns).toHaveLength(0);
    deferredSessionId = deferredData.session.id;

    // Active session check
    const activeRes = await req("/api/v1/interview/sessions/active", { token: tokenA });
    expect(activeRes.status).toBe(200);
    expect((activeRes.json.data as { session: { id: string } }).session.id).toBe(
      deferredSessionId
    );

    // Start + add manual/AI turn + cancel
    const started = await req(`/api/v1/interview/sessions/${deferredSessionId}/start`, {
      method: "POST",
      token: tokenA
    });
    expect(started.status).toBe(200);
    expect((started.json.data as { session: { status: string } }).session.status).toBe(
      "in_progress"
    );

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

    // 2. AI-generated session with 3 questions for any custom role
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
        total_questions: 3,
        question_source: "ai"
      }
    });
    expect(aiSessRes.status).toBe(201);
    const aiSessData = aiSessRes.json.data as {
      session: { id: string; status: string };
      turns: Array<{ id: string }>;
    };
    expect(aiSessData.session.status).toBe("in_progress");
    expect(aiSessData.turns).toHaveLength(3);
    aiSessionId = aiSessData.session.id;
    turn1Id = aiSessData.turns[0]!.id;
    turn2Id = aiSessData.turns[1]!.id;
    turn3Id = aiSessData.turns[2]!.id;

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
  });

  it("manages universal interview learning units/lessons and reflects real progress", async () => {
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

    const progressRes = await req("/api/v1/progress", { token: tokenA });
    expect(progressRes.status).toBe(200);
    const progData = progressRes.json.data as {
      interview_stats: { total_sessions: number; completed_sessions: number };
      learning_stats: { lessons_completed: number };
    };
    expect(progData.interview_stats.total_sessions).toBe(2);
    expect(progData.interview_stats.completed_sessions).toBe(1);
    expect(progData.learning_stats.lessons_completed).toBe(1);
  });

  it("enforces cross-account isolation, privacy export, delete session, and delete account", async () => {
    // User B MUST NOT read/modify User A's targets, sessions, or reports
    expect((await req(`/api/v1/interview-targets/${targetId}`, { token: tokenB })).status).toBe(404);
    expect((await req(`/api/v1/interview/sessions/${aiSessionId}`, { token: tokenB })).status).toBe(
      404
    );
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
      lesson_progress: unknown[];
    };
    expect(exportData.interview_targets).toHaveLength(1);
    expect(exportData.interview_sessions).toHaveLength(2);
    expect(exportData.interview_reports).toHaveLength(1);
    expect(exportData.lesson_progress).toHaveLength(1);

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
