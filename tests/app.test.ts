import { createHmac } from "node:crypto";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import app from "../src/app.js";
import { auth } from "../src/config/auth.js";
import { db } from "../src/db/client.js";
import { account as accountTable, user as userTable } from "../src/db/schema/auth.js";
import { interviewSessions, interviewTurns } from "../src/db/schema/interview.js";
import { learningPathModuleAttempts, learningPaths } from "../src/db/schema/learning.js";
import { createMockAiServer } from "./mock-ai-server.js";

const MOCK_AI_KEY = "test-integration-ai-key";
let mockAiServer: Server;
let originalAiBaseUrl: string | undefined;
let originalAiKey: string | undefined;

async function req(
  path: string,
  options: {
    method?: string;
    cookie?: string;
    body?: unknown;
    headers?: Record<string, string>;
  } = {}
) {
  const headers: Record<string, string> = {
    ...(options.headers ?? {})
  };
  if (options.cookie) {
    headers.Cookie = options.cookie;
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

/**
 * Controlled test-only helper that creates a verified Google OAuth user and a signed
 * Better Auth session cookie directly through Better Auth's internal adapter — without
 * enabling password sign-up/sign-in or bearer tokens.
 */
async function createCookieSessionUser(
  email: string,
  name: string,
  role: "user" | "admin" | "editor" = "user"
) {
  const ctx = await auth.$context;
  const createdUser = await ctx.internalAdapter.createUser({
    email,
    name,
    emailVerified: true
  });

  if (role !== "user") {
    await db.update(userTable).set({ role }).where(eq(userTable.id, createdUser.id));
  }

  await db.insert(accountTable).values({
    id: `google-acc-${createdUser.id}`,
    accountId: `google-sub-${createdUser.id}`,
    providerId: "google",
    userId: createdUser.id,
    createdAt: new Date(),
    updatedAt: new Date()
  });

  const createdSession = await ctx.internalAdapter.createSession(createdUser.id);
  const sig = createHmac("sha256", ctx.secret).update(createdSession.token).digest("base64");
  const cookieName = ctx.authCookies.sessionToken.name;
  const cookie = `${cookieName}=${encodeURIComponent(`${createdSession.token}.${sig}`)}`;

  return {
    cookie,
    sessionToken: createdSession.token,
    user: { id: createdUser.id, email: createdUser.email, name: createdUser.name }
  };
}

describe("INKARIER Backend — Interview Preparation Platform Integration Suite", () => {
  const suffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  const userAEmail = `usera-${suffix}@example.com`;
  const userBEmail = `userb-${suffix}@example.com`;
  const adminEmail = `admin-${suffix}@example.com`;

  let cookieA = "";
  let cookieB = "";
  let cookieAdmin = "";
  let targetId = "";
  let deferredSessionId = "";
  let aiSessionId = "";
  let turn1Id = "";
  let turn2Id = "";
  let turn3Id = "";
  let attempt1Id = "";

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
    await db
      .delete(userTable)
      .where(inArray(userTable.email, [userAEmail, userBEmail, adminEmail]))
      .catch(() => {});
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

  it("enforces Google OAuth-only auth, cookie sessions, onboarding gate (T-03), consents, and truthful empty states", async () => {
    // Guests get 401 on /me and all core APIs
    expect((await req("/api/v1/me")).status).toBe(401);
    expect((await req("/api/v1/interview-targets")).status).toBe(401);
    expect((await req("/api/v1/interview/sessions")).status).toBe(401);
    expect((await req("/api/v1/learning/path")).status).toBe(401);
    expect((await req("/api/v1/reports")).status).toBe(401);
    expect((await req("/api/v1/progress")).status).toBe(401);
    expect((await req("/api/v1/dashboard")).status).toBe(401);

    // Non-sensitive public API info stays accessible
    expect((await req("/api/v1")).status).toBe(200);

    // T-04: Email/password signup & signin endpoints are disabled
    const blockedSignUp = await req("/api/auth/sign-up/email", {
      method: "POST",
      body: { email: `blocked-${suffix}@example.com`, name: "Blocked", password: "Password123!" }
    });
    expect(blockedSignUp.status).toBeGreaterThanOrEqual(400);
    expect(blockedSignUp.status).toBeLessThan(500);

    const blockedSignIn = await req("/api/auth/sign-in/email", {
      method: "POST",
      body: { email: userAEmail, password: "Password123!" }
    });
    expect(blockedSignIn.status).toBeGreaterThanOrEqual(400);
    expect(blockedSignIn.status).toBeLessThan(500);

    // OAuth callback without valid state must NOT create a session cookie
    const invalidCallback = await req("/api/auth/callback/google?code=fake&state=invalid");
    expect(invalidCallback.headers.get("set-cookie") ?? "").not.toContain("inkarier.session_token=");

    const regA = await createCookieSessionUser(userAEmail, "Azka Interviewee");
    cookieA = regA.cookie;

    // T-04: Bearer token authentication is disabled for browser sessions
    const bearerAttempt = await req("/api/v1/me", {
      headers: { Authorization: `Bearer ${regA.sessionToken}` }
    });
    expect(bearerAttempt.status).toBe(401);

    const regB = await createCookieSessionUser(userBEmail, "User B Isolation");
    cookieB = regB.cookie;

    const regAdmin = await createCookieSessionUser(adminEmail, "Admin Content", "admin");
    cookieAdmin = regAdmin.cookie;

    // Session revocation via Better Auth sign-out works for cookie sessions
    const tempLogoutUser = await createCookieSessionUser(`logout-${suffix}@example.com`, "Temp Logout");
    expect((await req("/api/v1/me", { cookie: tempLogoutUser.cookie })).status).toBe(200);
    const signOutRes = await req("/api/auth/sign-out", {
      method: "POST",
      cookie: tempLogoutUser.cookie,
      headers: { Origin: "http://localhost:5173" },
      body: {}
    });
    expect(signOutRes.status).toBe(200);
    expect((await req("/api/v1/me", { cookie: tempLogoutUser.cookie })).status).toBe(401);
    await db.delete(userTable).where(eq(userTable.id, tempLogoutUser.user.id));

    const me = await req("/api/v1/me", { cookie: cookieA });
    expect(me.status).toBe(200);
    const routing = (me.json.data as { routing: Record<string, unknown> }).routing;
    expect(routing.onboarding_done).toBe(false);
    expect(routing.next_step).toBe("onboarding");
    expect(routing.riasec_done).toBeUndefined();

    // T-03: Incomplete user MUST receive 403 ONBOARDING_REQUIRED on all core domain APIs
    for (const guardedPath of [
      "/api/v1/interview-targets",
      "/api/v1/interview/sessions",
      "/api/v1/learning/path",
      "/api/v1/reports",
      "/api/v1/progress",
      "/api/v1/dashboard"
    ]) {
      const blocked = await req(guardedPath, { cookie: cookieA });
      expect(blocked.status).toBe(403);
      expect((blocked.json.error as { code: string }).code).toBe("ONBOARDING_REQUIRED");
    }

    // T-03: Incomplete user MUST still be able to access bootstrap, onboarding, consent, settings & privacy endpoints
    expect((await req("/api/v1/profile", { cookie: cookieA })).status).toBe(200);
    expect((await req("/api/v1/onboarding", { cookie: cookieA })).status).toBe(200);
    expect((await req("/api/v1/consents", { cookie: cookieA })).status).toBe(200);
    expect((await req("/api/v1/settings", { cookie: cookieA })).status).toBe(200);
    expect((await req("/api/v1/privacy", { cookie: cookieA })).status).toBe(200);
    expect((await req("/api/v1/privacy/export", { cookie: cookieA })).status).toBe(200);

    // Admin RBAC & T-09 Rubric Governance Approval Gate stay enforced independently of onboarding
    expect((await req("/api/v1/admin/rubrics", { cookie: cookieA })).status).toBe(403);
    expect((await req("/api/v1/admin/audit-logs", { cookie: cookieA })).status).toBe(403);

    const rubricsRes = await req("/api/v1/admin/rubrics", { cookie: cookieAdmin });
    expect(rubricsRes.status).toBe(200);
    const starV1 = (
      rubricsRes.json.data as {
        rubrics: Array<{ version: string; status: string; scoringEnabled: boolean }>;
      }
    ).rubrics.find((r) => r.version === "star-v1-id");
    expect(starV1).toBeTruthy();
    expect(starV1?.status).toBe("pending_approval");
    expect(starV1?.scoringEnabled).toBe(false);

    // T-09: Enabling scoring on an unapproved rubric MUST be blocked (400 RUBRIC_APPROVAL_REQUIRED)
    const prematureEnable = await req("/api/v1/admin/rubrics/star-v1-id", {
      method: "PATCH",
      cookie: cookieAdmin,
      body: { scoring_enabled: true }
    });
    expect(prematureEnable.status).toBe(400);
    expect((prematureEnable.json.error as { code: string }).code).toBe("RUBRIC_APPROVAL_REQUIRED");

    // T-09: Approving without audit reason MUST be blocked (400 APPROVAL_REASON_REQUIRED)
    const missingReasonApprove = await req("/api/v1/admin/rubrics/star-v1-id", {
      method: "PATCH",
      cookie: cookieAdmin,
      body: { status: "approved" }
    });
    expect(missingReasonApprove.status).toBe(400);
    expect((missingReasonApprove.json.error as { code: string }).code).toBe(
      "APPROVAL_REASON_REQUIRED"
    );

    // T-03: Completing onboarding without required fields returns 400 ONBOARDING_INCOMPLETE
    const incompleteOnboard = await req("/api/v1/onboarding", {
      method: "PATCH",
      cookie: cookieA,
      body: { education_context: "S1 Teknik Informatika", complete: true }
    });
    expect(incompleteOnboard.status).toBe(400);
    expect((incompleteOnboard.json.error as { code: string }).code).toBe("ONBOARDING_INCOMPLETE");

    // Partial onboarding save succeeds without marking complete
    const partialOnboard = await req("/api/v1/onboarding", {
      method: "PATCH",
      cookie: cookieA,
      body: { user_category: "fresh_graduate", onboarding_step: "pengalaman" }
    });
    expect(partialOnboard.status).toBe(200);
    expect(
      (partialOnboard.json.data as { routing: { onboarding_done: boolean } }).routing.onboarding_done
    ).toBe(false);

    // Complete onboarding with required fields
    const onboard = await req("/api/v1/onboarding", {
      method: "PATCH",
      cookie: cookieA,
      body: {
        experience_level: "beginner",
        education_context: "S1 Teknik Informatika",
        major: "Teknik Informatika",
        project_experience: "Membangun sistem backend dengan TypeScript dan PostgreSQL",
        highlighted_skills: ["TypeScript", "PostgreSQL", "REST API"],
        complete: true
      }
    });
    expect(onboard.status).toBe(200);
    const onboardData = onboard.json.data as {
      profile: { onboarding_completed_at: string | null };
      routing: { onboarding_done: boolean; next_step: string };
    };
    expect(onboardData.routing.onboarding_done).toBe(true);
    expect(onboardData.routing.next_step).toBe("dashboard");
    expect(onboardData.profile.onboarding_completed_at).toBeTruthy();

    // T-03: Consent is NOT inferred from onboarding completion
    const consentsAfterOnboard = await req("/api/v1/consents", { cookie: cookieA });
    expect(consentsAfterOnboard.status).toBe(200);
    expect((consentsAfterOnboard.json.data as { active: unknown[] }).active).toHaveLength(0);

    // T-03: Normal profile edits do NOT clear onboarding_completed_at
    const profileEdit = await req("/api/v1/profile", {
      method: "PATCH",
      cookie: cookieA,
      body: { location: "Jakarta" }
    });
    expect(profileEdit.status).toBe(200);
    expect(
      (profileEdit.json.data as { profile: { onboarding_completed_at: string | null } }).profile
        .onboarding_completed_at
    ).toBe(onboardData.profile.onboarding_completed_at);

    // Complete onboarding for User B so User B can exercise isolation tests on core APIs
    const onboardB = await req("/api/v1/onboarding", {
      method: "PATCH",
      cookie: cookieB,
      body: { user_category: "job_seeker", experience_level: "intermediate", complete: true }
    });
    expect(onboardB.status).toBe(200);

    // Legacy career/RIASEC/roadmap and static learning/question-bank routes must return 404
    expect((await req("/api/v1/assessments/riasec", { cookie: cookieA })).status).toBe(404);
    expect((await req("/api/v1/career-recommendations", { cookie: cookieA })).status).toBe(404);
    expect((await req("/api/v1/roadmap", { cookie: cookieA })).status).toBe(404);
    expect((await req("/api/v1/learning/units", { cookie: cookieA })).status).toBe(404);
    expect((await req("/api/v1/learning-resources", { cookie: cookieA })).status).toBe(404);
    expect((await req("/api/v1/learning/worlds/interview-basics", { cookie: cookieA })).status).toBe(404);
    expect((await req("/api/v1/admin/questions", { cookie: cookieAdmin })).status).toBe(404);
    expect((await req("/api/v1/admin/learning/units", { cookie: cookieAdmin })).status).toBe(404);

    // New onboarded user has zero default career targets, zero dummy stats, and ineligible learning path
    const targetsEmpty = await req("/api/v1/interview-targets", { cookie: cookieA });
    expect(targetsEmpty.status).toBe(200);
    expect((targetsEmpty.json.data as { total: number }).total).toBe(0);

    const learningEmpty = await req("/api/v1/learning/path", { cookie: cookieA });
    expect(learningEmpty.status).toBe(200);
    const lpEmpty = learningEmpty.json.data as {
      eligible: boolean;
      path: unknown;
      stats: { total_modules: number; passed_modules: number; total_attempts: number };
    };
    expect(lpEmpty.eligible).toBe(false);
    expect(lpEmpty.path).toBeNull();
    expect(lpEmpty.stats.total_modules).toBe(0);
    expect(lpEmpty.stats.passed_modules).toBe(0);

    const earlyLpGen = await req("/api/v1/learning/path/generate", {
      method: "POST",
      cookie: cookieA,
      body: {}
    });
    expect(earlyLpGen.status).toBe(422);

    // Empty state before any sessions or targets
    const dashEmpty = await req("/api/v1/dashboard", { cookie: cookieA });
    expect(dashEmpty.status).toBe(200);
    const dashEmptyData = dashEmpty.json.data as {
      is_empty_state: boolean;
      interview_stats: { total_sessions: number };
      learning_stats: { total_modules: number; has_active_path: boolean };
      learning_continue: unknown;
      recent_learning_activity: unknown[];
    };
    expect(dashEmptyData.is_empty_state).toBe(true);
    expect(dashEmptyData.interview_stats.total_sessions).toBe(0);
    expect(dashEmptyData.learning_stats.total_modules).toBe(0);
    expect(dashEmptyData.learning_stats.has_active_path).toBe(false);
    expect(dashEmptyData.learning_continue).toBeNull();
    expect(dashEmptyData.recent_learning_activity).toHaveLength(0);

    // Interview requires target context (rejects missing target_role & interview_target_id)
    const noTargetSession = await req("/api/v1/interview/sessions", {
      method: "POST",
      cookie: cookieA,
      body: { modality: "text", total_questions: 3 }
    });
    expect(noTargetSession.status).toBe(400);

    const reportsEmpty = await req("/api/v1/reports", { cookie: cookieA });
    expect(reportsEmpty.status).toBe(200);
    expect((reportsEmpty.json.data as { total: number }).total).toBe(0);

    // Consents + invalid enum validation (must return 400, not 500)
    const grantMic = await req("/api/v1/consents", {
      method: "POST",
      cookie: cookieA,
      body: { consent_type: "microphone", granted: true, policy_version: "v1" }
    });
    expect(grantMic.status).toBe(201);

    const invalidRevoke = await req("/api/v1/consents/not_a_consent_type/revoke", {
      method: "POST",
      cookie: cookieA
    });
    expect(invalidRevoke.status).toBe(400);

    const revokeMic = await req("/api/v1/consents/microphone/revoke", {
      method: "POST",
      cookie: cookieA
    });
    expect(revokeMic.status).toBe(200);
  });

  it("supports dynamic user-defined interview targets (no career_catalog restriction)", async () => {
    const created = await req("/api/v1/interview-targets", {
      method: "POST",
      cookie: cookieA,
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

    const listRes = await req("/api/v1/interview-targets", { cookie: cookieA });
    expect(listRes.status).toBe(200);
    expect((listRes.json.data as { total: number }).total).toBe(1);

    const updated = await req(`/api/v1/interview-targets/${targetId}`, {
      method: "PATCH",
      cookie: cookieA,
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
      cookie: cookieA,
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
      cookie: cookieA,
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
      cookie: cookieA
    });
    expect(beforeStart.status).toBe(409);

    // Active session check
    const activeRes = await req("/api/v1/interview/sessions/active", { cookie: cookieA });
    expect(activeRes.status).toBe(200);
    expect((activeRes.json.data as { session: { id: string } }).session.id).toBe(
      deferredSessionId
    );

    // Start session does NOT generate batch questions
    const started = await req(`/api/v1/interview/sessions/${deferredSessionId}/start`, {
      method: "POST",
      cookie: cookieA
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
      cookie: cookieA,
      body: {
        question_text: "Ceritakan kampanye digital yang pernah kamu jalankan.",
        is_follow_up: false
      }
    });
    expect(addedTurn.status).toBe(201);

    const cancelled = await req(`/api/v1/interview/sessions/${deferredSessionId}/cancel`, {
      method: "POST",
      cookie: cookieA
    });
    expect(cancelled.status).toBe(200);
    expect((cancelled.json.data as { status: string }).status).toBe("cancelled");

    // Cancelled session cannot request next question
    const nextAfterCancel = await req(
      `/api/v1/interview/sessions/${deferredSessionId}/next-question`,
      { method: "POST", cookie: cookieA }
    );
    expect(nextAfterCancel.status).toBe(409);

    // 2. Adaptive AI session linked to Target 1 (3 max questions including follow-up)
    const aiSessRes = await req("/api/v1/interview/sessions", {
      method: "POST",
      cookie: cookieA,
      headers: { "Idempotency-Key": `sess-ai-${suffix}` },
      body: {
        interview_target_id: targetId,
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
      cookie: cookieA
    });
    expect(startAi.status).toBe(200);
    expect((startAi.json.data as { turns: unknown[] }).turns).toHaveLength(0);

    // Turn 1 via next-question + Idempotency-Key replay check
    const nqKey1 = `nq-1-${suffix}`;
    const nq1 = await req(`/api/v1/interview/sessions/${aiSessionId}/next-question`, {
      method: "POST",
      cookie: cookieA,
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
      cookie: cookieA,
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
      cookie: cookieA,
      headers: { "Idempotency-Key": `nq-premature-${suffix}` }
    });
    expect(nqBeforeEval.status).toBe(409);
    expect((nqBeforeEval.json.error as { code: string }).code).toBe("PREVIOUS_TURN_NOT_EVALUATED");

    // Pause & resume
    expect(
      (
        await req(`/api/v1/interview/sessions/${aiSessionId}/pause`, {
          method: "POST",
          cookie: cookieA
        })
      ).status
    ).toBe(200);
    const resumed = await req(`/api/v1/interview/sessions/${aiSessionId}/resume`, {
      method: "POST",
      cookie: cookieA
    });
    expect(resumed.status).toBe(200);
    expect((resumed.json.data as { auto_open_mic: boolean }).auto_open_mic).toBe(false);

    // Turn 1: create attempt, edit transcript, submit with Idempotency-Key
    const att1 = await req(`/api/v1/interview/sessions/${aiSessionId}/turns/${turn1Id}/attempts`, {
      method: "POST",
      cookie: cookieA,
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
      cookie: cookieA,
      body: { transcript_text: editedText }
    });
    expect(editRes.status).toBe(200);
    expect((editRes.json.data as { transcript_edited: boolean }).transcript_edited).toBe(true);

    const idemKey = `eval-1-${suffix}`;
    const eval1 = await req(`/api/v1/interview/attempts/${attempt1Id}/submit`, {
      method: "POST",
      cookie: cookieA,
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
      cookie: cookieA,
      headers: { "Idempotency-Key": idemKey }
    });
    expect(replay.status).toBe(200);
    expect((replay.json.data as { idempotent_replay: boolean }).idempotent_replay).toBe(true);

    // Turn 2 via next-question (AI returns a follow-up referencing turn1Id)
    const nq2 = await req(`/api/v1/interview/sessions/${aiSessionId}/next-question`, {
      method: "POST",
      cookie: cookieA,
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
      cookie: cookieA,
      body: {
        transcript_text:
          "[[MOCK_FAKE_QUOTE]] Saya membantu tim menyelesaikan proyek tepat waktu.",
        transcript_source: "text"
      }
    });
    const att2Id = (att2.json.data as { id: string }).id;
    const eval2 = await req(`/api/v1/interview/attempts/${att2Id}/submit`, {
      method: "POST",
      cookie: cookieA,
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
      cookie: cookieA,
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
      cookie: cookieA,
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

    // Turn 3: Invalid AI response -> 502 AND turn status restored to "pending" AND user transcript preserved
    const att3 = await req(`/api/v1/interview/sessions/${aiSessionId}/turns/${turn3Id}/attempts`, {
      method: "POST",
      cookie: cookieA,
      body: {
        transcript_text:
          "[[MOCK_INVALID_RESPONSE]] Jawaban ini menguji pemulihan status turn saat AI gagal.",
        transcript_source: "text"
      }
    });
    const att3Id = (att3.json.data as { id: string }).id;
    const failedEval = await req(`/api/v1/interview/attempts/${att3Id}/submit`, {
      method: "POST",
      cookie: cookieA,
      headers: { "Idempotency-Key": `eval-3-fail-${suffix}` }
    });
    expect(failedEval.status).toBe(502);

    const sessionCheck = await req(`/api/v1/interview/sessions/${aiSessionId}`, { cookie: cookieA });
    const turn3State = (
      sessionCheck.json.data as {
        turns: Array<{
          id: string;
          status: string;
          attempts: Array<{ id: string; transcript_text: string }>;
        }>;
      }
    ).turns.find((t) => t.id === turn3Id);
    expect(turn3State?.status).toBe("pending");
    expect(turn3State?.attempts[0]?.transcript_text).toContain("pemulihan status turn");

    // Edit Turn 3 transcript to a valid STAR answer and submit -> gives 2nd SUFFICIENT evaluation
    const editAtt3 = await req(`/api/v1/interview/attempts/${att3Id}/transcript`, {
      method: "PATCH",
      cookie: cookieA,
      body: {
        transcript_text:
          "Saat tim menghadapi penurunan performa query laporan harian, saya bertugas menganalisis bottleneck database. " +
          "Saya menjalankan EXPLAIN ANALYZE, menambahkan partial index, dan memindahkan agregasi ke materialized view. " +
          "Hasilnya waktu muat laporan turun dari 12 detik menjadi 400 milidetik tanpa outage."
      }
    });
    expect(editAtt3.status).toBe(200);

    const eval3Ok = await req(`/api/v1/interview/attempts/${att3Id}/submit`, {
      method: "POST",
      cookie: cookieA,
      headers: { "Idempotency-Key": `eval-3-ok-${suffix}` }
    });
    expect(eval3Ok.status).toBe(201);
    expect(
      (eval3Ok.json.data as { evaluation: { status: string } }).evaluation.status
    ).toBe("SUFFICIENT");

    // T-05: Same Idempotency-Key with different transcript/attempt state triggers 409 IDEMPOTENCY_CONFLICT
    const evalConflict = await req(`/api/v1/interview/attempts/${attempt1Id}/submit`, {
      method: "POST",
      cookie: cookieA,
      headers: { "Idempotency-Key": `eval-3-ok-${suffix}` }
    });
    expect(evalConflict.status).toBe(409);
    expect((evalConflict.json.error as { code: string }).code).toBe("IDEMPOTENCY_CONFLICT");

    // T-06: Before completing the session, Learning Path MUST still be ineligible (completed_sessions = 0)
    const lpBeforeComplete = await req("/api/v1/learning/path", { cookie: cookieA });
    expect(lpBeforeComplete.status).toBe(200);
    expect((lpBeforeComplete.json.data as { status: string; eligible: boolean }).status).toBe(
      "needs_interview_data"
    );
    expect((lpBeforeComplete.json.data as { eligible: boolean }).eligible).toBe(false);

    // T-05: Complete session + verify idempotent replay on finalization
    const completeKey = `complete-ai-${suffix}`;
    const completed = await req(`/api/v1/interview/sessions/${aiSessionId}/complete`, {
      method: "POST",
      cookie: cookieA,
      headers: { "Idempotency-Key": completeKey }
    });
    expect(completed.status).toBe(200);
    expect((completed.json.data as { session: { status: string } }).session.status).toBe(
      "completed"
    );

    const completedReplay = await req(`/api/v1/interview/sessions/${aiSessionId}/complete`, {
      method: "POST",
      cookie: cookieA,
      headers: { "Idempotency-Key": completeKey }
    });
    expect(completedReplay.status).toBe(200);
    expect(
      (completedReplay.json.data as { already_completed: boolean }).already_completed
    ).toBe(true);

    // Completed session cannot request next question
    const nextAfterComplete = await req(
      `/api/v1/interview/sessions/${aiSessionId}/next-question`,
      { method: "POST", cookie: cookieA }
    );
    expect(nextAfterComplete.status).toBe(409);

    // T-05: Request AI session report + verify idempotent replay & conflict protection
    const reportKey = `report-ai-${suffix}`;
    const genReport = await req(`/api/v1/interview/sessions/${aiSessionId}/evaluate`, {
      method: "POST",
      cookie: cookieA,
      headers: { "Idempotency-Key": reportKey }
    });
    expect(genReport.status).toBe(200);
    const firstReportId = (genReport.json.data as { report_id: string; overall_score: number })
      .report_id;
    expect((genReport.json.data as { overall_score: number }).overall_score).toBe(82.5);

    const genReportReplay = await req(`/api/v1/interview/sessions/${aiSessionId}/evaluate`, {
      method: "POST",
      cookie: cookieA,
      headers: { "Idempotency-Key": reportKey }
    });
    expect(genReportReplay.status).toBe(200);
    expect((genReportReplay.json.data as { report_id: string }).report_id).toBe(firstReportId);
    expect((genReportReplay.json.data as { idempotent_replay: boolean }).idempotent_replay).toBe(
      true
    );

    const genReportConflict = await req(`/api/v1/interview/sessions/${aiSessionId}/evaluate`, {
      method: "POST",
      cookie: cookieA,
      headers: { "Idempotency-Key": reportKey },
      body: { request_ai_report: false }
    });
    expect(genReportConflict.status).toBe(409);
    expect((genReportConflict.json.error as { code: string }).code).toBe("IDEMPOTENCY_CONFLICT");

    const reportsList = await req("/api/v1/reports", { cookie: cookieA });
    expect(reportsList.status).toBe(200);
    expect((reportsList.json.data as { total: number }).total).toBe(1);

    const reportDetail = await req(`/api/v1/reports/${aiSessionId}`, { cookie: cookieA });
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
      cookie: cookieA,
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
        cookie: cookieA,
        headers: { "Idempotency-Key": `conc-1-${suffix}` }
      }),
      req(`/api/v1/interview/sessions/${concSessId}/next-question`, {
        method: "POST",
        cookie: cookieA,
        headers: { "Idempotency-Key": `conc-2-${suffix}` }
      })
    ]);
    const concStatuses = [c1.status, c2.status].sort();
    expect(concStatuses).toEqual([201, 409]);

    const concHistory = await req(`/api/v1/interview/sessions/${concSessId}/turns`, {
      cookie: cookieA
    });
    expect((concHistory.json.data as { turns: unknown[] }).turns).toHaveLength(1);

    // T-13: Provisional realtime assessment proxy (ownership, provisional redaction, failure isolation, finalize race)
    const concTurnId = (
      concHistory.json.data as { turns: Array<{ id: string }> }
    ).turns[0]!.id;

    const rtOk = await req(
      `/api/v1/interview/sessions/${concSessId}/turns/${concTurnId}/realtime-assessment`,
      {
        method: "POST",
        cookie: cookieA,
        body: {
          transcript:
            "Saat proyek kampus mengalami lonjakan trafik, saya merancang ulang indeks database agar respons API cepat.",
          sequence_number: 1
        }
      }
    );
    expect(rtOk.status).toBe(200);
    const rtData = rtOk.json.data as Record<string, unknown>;
    expect(rtData.provisional).toBe(true);
    expect(rtData.official_score_authority).toBe(false);
    // Official numeric scores must NEVER be exposed in provisional realtime cue
    expect(rtData.overall_score).toBeUndefined();
    expect(rtData.rubric_score_0_to_4).toBeUndefined();
    expect(rtData.dimension_scores).toBeUndefined();

    // Realtime AI failure returns 503 retryable without altering session or losing data
    const rtFail = await req(
      `/api/v1/interview/sessions/${concSessId}/turns/${concTurnId}/realtime-assessment`,
      {
        method: "POST",
        cookie: cookieA,
        body: {
          transcript: "[[MOCK_RT_FAIL]] jawaban uji gagal sementara saat mengetik.",
          sequence_number: 2
        }
      }
    );
    expect(rtFail.status).toBe(503);

    // Cross-user IDOR rejected with 404
    const rtOther = await req(
      `/api/v1/interview/sessions/${concSessId}/turns/${concTurnId}/realtime-assessment`,
      {
        method: "POST",
        cookie: cookieB,
        body: {
          transcript: "Mencoba akses sesi milik user lain secara tidak sah.",
          sequence_number: 1
        }
      }
    );
    expect(rtOther.status).toBe(404);

    // Finalized session race -> rejected with 409 SESSION_NOT_ACTIVE (cannot overwrite completed session)
    const rtFinalized = await req(
      `/api/v1/interview/sessions/${aiSessionId}/turns/${turn1Id}/realtime-assessment`,
      {
        method: "POST",
        cookie: cookieA,
        body: {
          transcript: "Late partial event after finalization.",
          sequence_number: 9
        }
      }
    );
    expect(rtFinalized.status).toBe(409);
    expect((rtFinalized.json.error as { code: string }).code).toBe("SESSION_NOT_ACTIVE");

    // 4. AI service unavailable never creates a static fallback question
    const failSess = await req("/api/v1/interview/sessions", {
      method: "POST",
      cookie: cookieA,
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
      cookie: cookieA
    });
    expect(failNq.status).toBe(503);
    const failTurns = await req(`/api/v1/interview/sessions/${failSessId}/turns`, { cookie: cookieA });
    expect((failTurns.json.data as { turns: unknown[] }).turns).toHaveLength(0);

    // 5. Invalid parent_turn_id from AI is rejected with 502 and nothing is stored
    const badParentSess = await req("/api/v1/interview/sessions", {
      method: "POST",
      cookie: cookieA,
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
      cookie: cookieA
    });
    expect(badParentNq.status).toBe(502);

    // 6. Legacy batch session recovery remains intact
    const meA = await req("/api/v1/me", { cookie: cookieA });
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
      cookie: cookieA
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
      cookie: cookieA
    });
    expect(legacyStart.status).toBe(200);
    expect((legacyStart.json.data as { turns: unknown[] }).turns).toHaveLength(2);

    // Clean up extra test sessions so subsequent assertions keep exact counts
    for (const sid of [concSessId, failSessId, badParentSessId, legacySession!.id]) {
      await req(`/api/v1/interview/sessions/${sid}`, { method: "DELETE", cookie: cookieA });
    }
  });

  it("generates AI Personalized Learning Path from evaluated interview evidence and grades module tests", async () => {
    type Json = Record<string, any>;

    // User A now has >= 2 AI-evaluated turns, so learning path is eligible but not yet generated
    const beforeGen = await req("/api/v1/learning/path", { cookie: cookieA });
    expect(beforeGen.status).toBe(200);
    const beforeData = beforeGen.json.data as Json;
    expect(beforeData.eligible).toBe(true);
    expect(beforeData.path).toBeNull();

    // User B (no evaluated interview) remains ineligible
    const userBPath = await req("/api/v1/learning/path", { cookie: cookieB });
    expect(userBPath.status).toBe(200);
    expect((userBPath.json.data as Json).eligible).toBe(false);
    expect((userBPath.json.data as Json).path).toBeNull();
    expect(
      (await req("/api/v1/learning/path/generate", { method: "POST", cookie: cookieB, body: {} }))
        .status
    ).toBe(422);

    // Generate personalized path for User A via AI
    const lpGenKey = `lp-gen-${suffix}`;
    const genRes = await req("/api/v1/learning/path/generate", {
      method: "POST",
      cookie: cookieA,
      headers: { "Idempotency-Key": lpGenKey },
      body: { max_modules: 2, questions_per_module: 2 }
    });
    expect(genRes.status).toBe(201);
    const genData = genRes.json.data as Json;
    expect(genData.path.source).toBe("llm_validated");
    expect(genData.path.evidence_summary.actual_evaluated_answers).toBe(2);
    expect(genData.path.modules.length).toBeGreaterThanOrEqual(1);
    const firstPathId = genData.path.id as string;
    const originalPathTargetRole = genData.path.target_role as string;

    // Answer keys, private expected_elements, and tokens must NEVER leak to client
    const rawJson = JSON.stringify(genData);
    expect(rawJson).not.toContain("correct_option_id");
    expect(rawJson).not.toContain("answer_key_token");
    expect(rawJson).not.toContain("expected_elements");

    // T-05: Learning path generation idempotency (explicit key replay, conflict, and refresh replay without key)
    const genReplayKey = await req("/api/v1/learning/path/generate", {
      method: "POST",
      cookie: cookieA,
      headers: { "Idempotency-Key": lpGenKey },
      body: { max_modules: 2, questions_per_module: 2 }
    });
    expect(genReplayKey.status).toBe(200);
    expect((genReplayKey.json.data as Json).idempotent_replay).toBe(true);
    expect((genReplayKey.json.data as Json).path.id).toBe(firstPathId);

    const genConflict = await req("/api/v1/learning/path/generate", {
      method: "POST",
      cookie: cookieA,
      headers: { "Idempotency-Key": lpGenKey },
      body: { max_modules: 1, questions_per_module: 2 }
    });
    expect(genConflict.status).toBe(409);
    expect((genConflict.json.error as { code: string }).code).toBe("IDEMPOTENCY_CONFLICT");

    // Page refresh / repeated call without key for identical evidence & config replays existing active path
    const genRefreshReplay = await req("/api/v1/learning/path/generate", {
      method: "POST",
      cookie: cookieA,
      body: { max_modules: 2, questions_per_module: 2 }
    });
    expect(genRefreshReplay.status).toBe(200);
    expect((genRefreshReplay.json.data as Json).idempotent_replay).toBe(true);
    expect((genRefreshReplay.json.data as Json).path.id).toBe(firstPathId);

    // T-06: Verify source_evaluation_ids and provenance stored in DB; editing target does NOT mutate path snapshot
    const [storedPathRow] = await db
      .select()
      .from(learningPaths)
      .where(eq(learningPaths.id, firstPathId))
      .limit(1);
    expect(storedPathRow).toBeTruthy();
    expect(Array.isArray(storedPathRow?.evidenceSummaryJson?.source_evaluation_ids)).toBe(true);
    expect((storedPathRow?.evidenceSummaryJson?.source_evaluation_ids as string[]).length).toBe(2);

    await req(`/api/v1/interview-targets/${targetId}`, {
      method: "PATCH",
      cookie: cookieA,
      body: { target_role: "Edited Target Role Snapshot Check" }
    });
    const pathAfterTargetEdit = await req(`/api/v1/learning/path?target_id=${targetId}`, {
      cookie: cookieA
    });
    expect((pathAfterTargetEdit.json.data as Json).path.target_role).toBe(originalPathTargetRole);

    const moduleId = genData.path.modules[0].module_id as string;

    // Fetch module detail
    const modDetail = await req(`/api/v1/learning/path/modules/${moduleId}`, { cookie: cookieA });
    expect(modDetail.status).toBe(200);
    expect(JSON.stringify(modDetail.json.data)).not.toContain("correct_option_id");
    expect(JSON.stringify(modDetail.json.data)).not.toContain("expected_elements");
    expect(JSON.stringify(modDetail.json.data)).not.toContain("answer_key_token");

    // Cross-account isolation (T-10 IDOR): User B cannot read or submit grading for User A's Learning Path or target
    expect((await req(`/api/v1/learning/path?target_id=${targetId}`, { cookie: cookieB })).status).toBe(
      404
    );
    expect(
      (
        await req(`/api/v1/learning/path/modules/${moduleId}?path_id=${firstPathId}`, {
          cookie: cookieB
        })
      ).status
    ).toBe(404);
    expect(
      (
        await req(`/api/v1/learning/path/modules/${moduleId}/attempts?path_id=${firstPathId}`, {
          method: "POST",
          cookie: cookieB,
          body: { submissions: [{ item_id: "item-mcq-1", selected_option_id: "B" }] }
        })
      ).status
    ).toBe(404);

    // Submit module test attempt (graded via AI service)
    const lpAttKey = `lp-att-${suffix}`;
    const validSubmissions = [
      { item_id: "item-mcq-1", selected_option_id: "B" },
      {
        item_id: "item-star-1",
        answer_text:
          "Saya menambahkan composite index pada PostgreSQL sehingga latensi API turun dari 1.2 detik menjadi 180 milidetik."
      }
    ];
    const attemptRes = await req(`/api/v1/learning/path/modules/${moduleId}/attempts`, {
      method: "POST",
      cookie: cookieA,
      headers: { "Idempotency-Key": lpAttKey },
      body: { submissions: validSubmissions }
    });
    expect(attemptRes.status).toBe(201);
    const attemptData = attemptRes.json.data as Json;
    expect(attemptData.result.passed).toBe(true);
    expect(attemptData.result.score_percentage).toBe(100);
    expect(attemptData.attempt_number).toBe(1);

    // T-05: Retrying module attempt with same Idempotency-Key replays without incrementing attempt_number
    const attemptReplay = await req(`/api/v1/learning/path/modules/${moduleId}/attempts`, {
      method: "POST",
      cookie: cookieA,
      headers: { "Idempotency-Key": lpAttKey },
      body: { submissions: validSubmissions }
    });
    expect(attemptReplay.status).toBe(200);
    expect((attemptReplay.json.data as Json).idempotent_replay).toBe(true);
    expect((attemptReplay.json.data as Json).attempt_number).toBe(1);
    expect((attemptReplay.json.data as Json).attempt_id).toBe(attemptData.attempt_id);

    // T-05: Same Idempotency-Key with different module answers returns 409 IDEMPOTENCY_CONFLICT
    const attemptConflict = await req(`/api/v1/learning/path/modules/${moduleId}/attempts`, {
      method: "POST",
      cookie: cookieA,
      headers: { "Idempotency-Key": lpAttKey },
      body: { submissions: [{ item_id: "item-mcq-1", selected_option_id: "A" }] }
    });
    expect(attemptConflict.status).toBe(409);
    expect((attemptConflict.json.error as { code: string }).code).toBe("IDEMPOTENCY_CONFLICT");

    // T-06: Stored submission snapshot must NOT contain answer keys or private grading tokens
    const [storedAttemptRow] = await db
      .select()
      .from(learningPathModuleAttempts)
      .where(eq(learningPathModuleAttempts.id, attemptData.attempt_id as string))
      .limit(1);
    expect(JSON.stringify(storedAttemptRow?.submissionsJson ?? [])).not.toContain("correct_option_id");
    expect(JSON.stringify(storedAttemptRow?.submissionsJson ?? [])).not.toContain("answer_key_token");

    // Progress & dashboard reflect real personalized learning path progress
    const progressRes = await req("/api/v1/progress", { cookie: cookieA });
    expect(progressRes.status).toBe(200);
    const progData = progressRes.json.data as Json;
    expect(progData.learning_stats.has_active_path).toBe(true);
    expect(progData.learning_stats.total_modules).toBe(1);
    expect(progData.learning_stats.passed_modules).toBe(1);
    expect(progData.learning_stats.total_attempts).toBe(1);
    expect(progData.learning_stats.progress_percent).toBe(100);
    expect(progData.recent_learning_activity).toHaveLength(1);
    expect(progData.is_empty_state).toBe(false);

    const historyRes = await req("/api/v1/learning/history", { cookie: cookieA });
    expect(historyRes.status).toBe(200);
    expect((historyRes.json.data as Json).paths).toHaveLength(1);
    expect((historyRes.json.data as Json).recent_attempts).toHaveLength(1);

    // Multi-target active Learning Path isolation (user_id, target_id) + concurrency test:
    // Create Target 2 for User A and complete 2 evaluated turns on it
    const target2Res = await req("/api/v1/interview-targets", {
      method: "POST",
      cookie: cookieA,
      body: {
        target_role: "Backend Engineer [[MOCK_LP_SLOW]]",
        experience_level: "intermediate",
        interview_language: "id-ID",
        interview_type: "technical",
        is_default: false
      }
    });
    expect(target2Res.status).toBe(201);
    const target2Id = (target2Res.json.data as Json).target.id as string;

    const sess2Res = await req("/api/v1/interview/sessions", {
      method: "POST",
      cookie: cookieA,
      body: { interview_target_id: target2Id, modality: "text", total_questions: 2, auto_start: true }
    });
    expect(sess2Res.status).toBe(201);
    const sess2Id = (sess2Res.json.data as Json).session.id as string;

    for (let i = 1; i <= 2; i += 1) {
      const nq = await req(`/api/v1/interview/sessions/${sess2Id}/next-question`, {
        method: "POST",
        cookie: cookieA
      });
      expect(nq.status).toBe(201);
      const tId = (nq.json.data as Json).turn.id as string;
      const att = await req(`/api/v1/interview/sessions/${sess2Id}/turns/${tId}/attempts`, {
        method: "POST",
        cookie: cookieA,
        body: {
          transcript_text:
            "Saat menangani lonjakan trafik API, saya menambahkan connection pooling dan index sehingga latensi turun 50 persen.",
          transcript_source: "text"
        }
      });
      expect(att.status).toBe(201);
      const attId = (att.json.data as Json).id as string;
      const sub = await req(`/api/v1/interview/attempts/${attId}/submit`, {
        method: "POST",
        cookie: cookieA,
        headers: { "Idempotency-Key": `t2-sub-${i}-${suffix}` },
        body: {}
      });
      expect(sub.status).toBe(201);
    }

    // T-06: Before completing Target 2's session, Target 2 MUST be ineligible (422)
    const genT2Early = await req("/api/v1/learning/path/generate", {
      method: "POST",
      cookie: cookieA,
      body: { target_id: target2Id, max_modules: 1, questions_per_module: 2 }
    });
    expect(genT2Early.status).toBe(422);

    // T-05: Concurrent finalization of Target 2 session must succeed cleanly without duplicate reports
    const [compT2A, compT2B] = await Promise.all([
      req(`/api/v1/interview/sessions/${sess2Id}/complete`, { method: "POST", cookie: cookieA }),
      req(`/api/v1/interview/sessions/${sess2Id}/complete`, { method: "POST", cookie: cookieA })
    ]);
    expect(compT2A.status).toBe(200);
    expect(compT2B.status).toBe(200);

    // T-06: Concurrent generation on Target 2 safely serializes ([201, 409]) with zero 500 errors
    const [genT2First, genT2Concurrent] = await Promise.all([
      req("/api/v1/learning/path/generate", {
        method: "POST",
        cookie: cookieA,
        headers: { "Idempotency-Key": `lp-t2-a-${suffix}` },
        body: { target_id: target2Id, max_modules: 1, questions_per_module: 2 }
      }),
      req("/api/v1/learning/path/generate", {
        method: "POST",
        cookie: cookieA,
        headers: { "Idempotency-Key": `lp-t2-b-${suffix}` },
        body: { target_id: target2Id, max_modules: 1, questions_per_module: 2 }
      })
    ]);
    expect([genT2First.status, genT2Concurrent.status].sort()).toEqual([201, 409]);
    const genT2 = genT2First.status === 201 ? genT2First : genT2Concurrent;
    const pathT2Id = (genT2.json.data as Json).path.id as string;
    expect((genT2.json.data as Json).path.target_id).toBe(target2Id);

    const checkT1Before = await req(`/api/v1/learning/path?target_id=${targetId}`, { cookie: cookieA });
    expect(checkT1Before.status).toBe(200);
    const pathT1FirstId = (checkT1Before.json.data as Json).path.id as string;
    expect(pathT1FirstId).not.toBe(pathT2Id);

    // Generating a new path for Target 1 supersedes old Target 1 path, NOT Target 2's active path
    const genT1Again = await req("/api/v1/learning/path/generate", {
      method: "POST",
      cookie: cookieA,
      headers: { "Idempotency-Key": `lp-t1-again-${suffix}` },
      body: { session_id: aiSessionId, target_id: targetId, max_modules: 1, questions_per_module: 2 }
    });
    expect(genT1Again.status).toBe(201);
    const pathT1SecondId = (genT1Again.json.data as Json).path.id as string;
    expect(pathT1SecondId).not.toBe(pathT1FirstId);

    const checkT2After = await req(`/api/v1/learning/path?target_id=${target2Id}`, { cookie: cookieA });
    expect(checkT2After.status).toBe(200);
    expect((checkT2After.json.data as Json).path.id).toBe(pathT2Id);
    expect((checkT2After.json.data as Json).path.status).toBe("active");

    // User A Target 1 has max 1 active path, Target 2 has 1 active path, User B still has 0
    const histAfter = (await req("/api/v1/learning/history", { cookie: cookieA })).json.data as Json;
    const activePathsA = (histAfter.paths as Array<{ id: string; target_id: string; status: string }>)
      .filter((p) => p.status === "active");
    expect(activePathsA).toHaveLength(2);
    expect(activePathsA.map((p) => p.target_id).sort()).toEqual([targetId, target2Id].sort());
    expect(((await req("/api/v1/learning/path", { cookie: cookieB })).json.data as Json).path).toBeNull();

    // Clean up extra session & target so subsequent privacy export counts remain exact
    await req(`/api/v1/interview/sessions/${sess2Id}`, { method: "DELETE", cookie: cookieA });
    await req(`/api/v1/interview-targets/${target2Id}`, { method: "DELETE", cookie: cookieA });
  });

  it("enforces cross-account isolation, privacy export, delete session, and delete account", async () => {
    // User B MUST NOT read/modify/delete User A's targets, sessions, or reports
    expect((await req(`/api/v1/interview-targets/${targetId}`, { cookie: cookieB })).status).toBe(404);
    expect(
      (
        await req(`/api/v1/interview-targets/${targetId}`, {
          method: "PATCH",
          cookie: cookieB,
          body: { target_role: "Hijacked Role" }
        })
      ).status
    ).toBe(404);
    expect((await req(`/api/v1/interview/sessions/${aiSessionId}`, { cookie: cookieB })).status).toBe(
      404
    );
    expect(
      (
        await req(`/api/v1/interview/sessions/${aiSessionId}`, {
          method: "DELETE",
          cookie: cookieB
        })
      ).status
    ).toBe(404);
    expect(
      (
        await req(`/api/v1/interview/sessions/${aiSessionId}/next-question`, {
          method: "POST",
          cookie: cookieB
        })
      ).status
    ).toBe(404);
    expect((await req(`/api/v1/reports/${aiSessionId}`, { cookie: cookieB })).status).toBe(404);

    // T-10: AI internal endpoint rejects requests without valid internal API key (401)
    const unauthAiRes = await fetch(
      new URL("/internal/v1/evidence-extractions", process.env.AI_SERVICE_BASE_URL),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({})
      }
    );
    expect(unauthAiRes.status).toBe(401);

    // Persisted-only report guarantee: deferredSessionId has no persisted report
    expect((await req(`/api/v1/reports/${deferredSessionId}`, { cookie: cookieA })).status).toBe(404);
    const reportsList = await req("/api/v1/reports", { cookie: cookieA });
    expect(reportsList.status).toBe(200);
    expect((reportsList.json.data as { total: number }).total).toBe(1);

    // Privacy info & export
    const privInfo = await req("/api/v1/privacy", { cookie: cookieA });
    expect(privInfo.status).toBe(200);

    const exported = await req("/api/v1/privacy/export", { cookie: cookieA });
    expect(exported.status).toBe(200);
    const exportData = exported.json.data as {
      interview_targets: unknown[];
      interview_sessions: unknown[];
      interview_reports: unknown[];
      learning_paths: unknown[];
      learning_path_module_attempts: unknown[];
    };
    expect(exportData.interview_targets).toHaveLength(1);
    expect(exportData.interview_sessions).toHaveLength(2);
    expect(exportData.interview_reports).toHaveLength(1);
    expect(exportData.learning_paths).toHaveLength(2);
    expect(exportData.learning_path_module_attempts).toHaveLength(1);

    // Delete single session
    expect(
      (
        await req(`/api/v1/interview/sessions/${deferredSessionId}`, {
          method: "DELETE",
          cookie: cookieA
        })
      ).status
    ).toBe(200);
    expect(
      (await req(`/api/v1/interview/sessions/${deferredSessionId}`, { cookie: cookieA })).status
    ).toBe(404);

    // T-11: Derived coaching artifacts (review, summary, instructor) + caching + partial failure isolation + tracking compatibility
    const coachRev1 = await req(`/api/v1/interview/sessions/${aiSessionId}/coaching/review`, {
      method: "POST",
      cookie: cookieA,
      body: {}
    });
    expect(coachRev1.status).toBe(200);
    const coachRev1Data = coachRev1.json.data as {
      cached: boolean;
      canonical_score_unchanged: boolean;
      artifact: { artifact_role: string; canonical_score_authority: boolean; payload: Record<string, unknown> };
    };
    expect(coachRev1Data.cached).toBe(false);
    expect(coachRev1Data.canonical_score_unchanged).toBe(true);
    expect(coachRev1Data.artifact.artifact_role).toBe("derived_coaching");
    expect(coachRev1Data.artifact.canonical_score_authority).toBe(false);

    // Duplicate/refresh request reuses cached artifact without triggering duplicate LLM call
    const coachRev2 = await req(`/api/v1/interview/sessions/${aiSessionId}/coaching/review`, {
      method: "POST",
      cookie: cookieA,
      body: {}
    });
    expect(coachRev2.status).toBe(200);
    expect((coachRev2.json.data as { cached: boolean }).cached).toBe(true);

    // Summary artifact (bullet_points)
    const coachSum = await req(`/api/v1/interview/sessions/${aiSessionId}/coaching/summary`, {
      method: "POST",
      cookie: cookieA,
      body: { style: "bullet_points" }
    });
    expect(coachSum.status).toBe(200);
    expect(
      (coachSum.json.data as { artifact: { variant_key: string; canonical_score_authority: boolean } })
        .artifact.variant_key
    ).toBe("bullet_points");

    // Per-turn Instructor artifact + partial failure isolation (report score MUST remain 82.5)
    const reportForCoach = await req(`/api/v1/reports/${aiSessionId}`, { cookie: cookieA });
    const firstTurnId = (
      reportForCoach.json.data as { turns: Array<{ turn_id: string }> }
    ).turns[0]!.turn_id;

    const coachInst = await req(`/api/v1/interview/sessions/${aiSessionId}/coaching/instructor`, {
      method: "POST",
      cookie: cookieA,
      body: { turn_id: firstTurnId, user_question: "Bagaimana memperbaiki bagian Result?" }
    });
    expect(coachInst.status).toBe(200);
    const instPayloadStr = JSON.stringify(coachInst.json.data);
    // Raw transcript is not persisted in derived coaching payload
    expect(instPayloadStr).not.toContain("transcriptText");

    const coachInstFail = await req(
      `/api/v1/interview/sessions/${aiSessionId}/coaching/instructor`,
      {
        method: "POST",
        cookie: cookieA,
        body: { turn_id: firstTurnId, user_question: "[[MOCK_COACHING_FAIL]]", force_refresh: true }
      }
    );
    expect(coachInstFail.status).toBe(503);

    // Canonical report score remains untouched (82.5) despite coaching artifacts & partial failure
    const reportAfterCoach = await req(`/api/v1/reports/${aiSessionId}`, { cookie: cookieA });
    expect(reportAfterCoach.status).toBe(200);
    expect(
      (reportAfterCoach.json.data as { summary: { overall_score: number } }).summary.overall_score
    ).toBe(82.5);

    // Cross-user IDOR on coaching & tracking target filter
    expect(
      (await req(`/api/v1/interview/sessions/${aiSessionId}/coaching`, { cookie: cookieB })).status
    ).toBe(404);
    expect(
      (
        await req(`/api/v1/interview/sessions/${aiSessionId}/coaching/review`, {
          method: "POST",
          cookie: cookieB,
          body: {}
        })
      ).status
    ).toBe(404);

    // Tracking with 1 scored completed session -> honest insufficient_data (never fabricates trend)
    const trkOne = await req("/api/v1/progress/tracking", { cookie: cookieA });
    expect(trkOne.status).toBe(200);
    const trkOneData = trkOne.json.data as {
      status: string;
      learning_progress_separate: boolean;
      ai_tracking: unknown;
      official_metrics: { valid_scored_sessions: number };
    };
    expect(trkOneData.status).toBe("insufficient_data");
    expect(trkOneData.learning_progress_separate).toBe(true);
    expect(trkOneData.ai_tracking).toBeNull();
    expect(trkOneData.official_metrics.valid_scored_sessions).toBe(1);

    // Clean up test accounts
    expect((await req("/api/v1/account", { method: "DELETE", cookie: cookieA })).status).toBe(200);
    expect((await req("/api/v1/account", { method: "DELETE", cookie: cookieB })).status).toBe(200);
    expect((await req("/api/v1/account", { method: "DELETE", cookie: cookieAdmin })).status).toBe(
      200
    );
    expect((await req("/api/v1/me", { cookie: cookieA })).status).toBe(401);
  });
});
