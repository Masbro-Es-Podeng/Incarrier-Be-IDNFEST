import { Hono } from "hono";
import { env } from "../../config/env.js";
import type { interviewSessionStatusEnum } from "../../db/schema/enums.js";
import {
  getAuthUser,
  getIdempotencyKey,
  jsonData,
  parseJsonBody,
  parseOptionalJsonBody,
  parseQueryParam,
  parseUuidParam,
  validateWithSchema
} from "../../lib/http.js";
import { requireAuth } from "../../middleware/auth.js";
import { requireOnboardingComplete } from "../../middleware/guards.js";
import { rateLimit } from "../../middleware/rate-limit.js";
import type { AppEnv } from "../../types/app.js";
import { z } from "zod";
import {
  createAttemptSchema,
  createSessionSchema,
  createTurnSchema,
  editTranscriptSchema,
  evaluateSessionSchema,
  nextQuestionSchema,
  realtimeAssessmentBodySchema,
  startSessionSchema,
  submitAttemptSchema
} from "./schemas.js";
import { requestProvisionalRealtimeCue } from "./realtime.js";
import {
  addInterviewTurn,
  cancelInterviewSession,
  completeInterviewSession,
  createAttempt,
  createInterviewSession,
  generateNextAdaptiveQuestion,
  getActiveSession,
  getAttemptEvaluationStatus,
  getConversationHistory,
  getSessionDetail,
  listSessions,
  pauseInterviewSession,
  requestSessionReportEvaluation,
  resumeInterviewSession,
  retryAttemptEvaluation,
  startInterviewSession,
  submitAttemptForEvaluation,
  updateAttemptTranscript
} from "./service.js";

const sessionStatusFilterSchema = z.enum([
  "created",
  "in_progress",
  "paused",
  "completed",
  "cancelled",
  "failed"
]);

export const interviewRoutes = new Hono<AppEnv>();
interviewRoutes.use("*", requireAuth, requireOnboardingComplete);

const evalRateLimit = rateLimit({
  bucket: "evaluation",
  limit: env.EVALUATION_RATE_LIMIT_MAX,
  windowMs: env.RATE_LIMIT_WINDOW_MS
});

const realtimeRateLimit = rateLimit({
  bucket: "realtime_assessment",
  limit: Math.max(env.EVALUATION_RATE_LIMIT_MAX, 30),
  windowMs: env.RATE_LIMIT_WINDOW_MS
});

interviewRoutes.get("/sessions", async (c) => {
  const user = getAuthUser(c);
  const rawStatus = parseQueryParam(c, "status");
  const status = rawStatus
    ? (validateWithSchema(
        sessionStatusFilterSchema,
        rawStatus
      ) as (typeof interviewSessionStatusEnum.enumValues)[number])
    : undefined;
  const rawLimit = Number(parseQueryParam(c, "limit") ?? 20);
  const rawOffset = Number(parseQueryParam(c, "offset") ?? 0);
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(1, Math.trunc(rawLimit)), 100) : 20;
  const offset = Number.isFinite(rawOffset) ? Math.max(0, Math.trunc(rawOffset)) : 0;

  const result = await listSessions(user.id, { status, limit, offset });
  return jsonData(c, result);
});

interviewRoutes.get("/sessions/active", async (c) => {
  const user = getAuthUser(c);
  const result = await getActiveSession(user.id);
  return jsonData(c, result);
});

interviewRoutes.post("/sessions", async (c) => {
  const user = getAuthUser(c);
  const body = await parseJsonBody(c, createSessionSchema);
  const idempotencyKey = getIdempotencyKey(c, false);

  const result = await createInterviewSession(user.id, body, {
    requestId: c.get("requestId"),
    actorRole: user.role,
    idempotencyKey
  });

  return jsonData(c, result.data, result.status);
});

interviewRoutes.get("/sessions/:id", async (c) => {
  const user = getAuthUser(c);
  const sessionId = parseUuidParam(c.req.param("id"), "id");
  const result = await getSessionDetail(user.id, sessionId);
  return jsonData(c, result);
});

interviewRoutes.post("/sessions/:id/start", async (c) => {
  const user = getAuthUser(c);
  const sessionId = parseUuidParam(c.req.param("id"), "id");
  await parseOptionalJsonBody(c, startSessionSchema);

  const result = await startInterviewSession(user.id, sessionId, {
    requestId: c.get("requestId"),
    actorRole: user.role
  });
  return jsonData(c, result);
});

interviewRoutes.post("/sessions/:id/next-question", evalRateLimit, async (c) => {
  const user = getAuthUser(c);
  const sessionId = parseUuidParam(c.req.param("id"), "id");
  await parseOptionalJsonBody(c, nextQuestionSchema);
  const idempotencyKey = getIdempotencyKey(c, false);

  const result = await generateNextAdaptiveQuestion(user.id, sessionId, {
    idempotencyKey,
    requestId: c.get("requestId"),
    actorRole: user.role
  });
  return jsonData(c, result.data, result.status);
});

interviewRoutes.post("/sessions/:id/pause", async (c) => {
  const user = getAuthUser(c);
  const sessionId = parseUuidParam(c.req.param("id"), "id");
  const result = await pauseInterviewSession(user.id, sessionId);
  return jsonData(c, result);
});

interviewRoutes.post("/sessions/:id/resume", async (c) => {
  const user = getAuthUser(c);
  const sessionId = parseUuidParam(c.req.param("id"), "id");
  const result = await resumeInterviewSession(user.id, sessionId);
  return jsonData(c, result);
});

interviewRoutes.post("/sessions/:id/complete", async (c) => {
  const user = getAuthUser(c);
  const sessionId = parseUuidParam(c.req.param("id"), "id");
  const idempotencyKey = getIdempotencyKey(c, false);
  const result = await completeInterviewSession(user.id, sessionId, {
    requestId: c.get("requestId"),
    actorRole: user.role,
    idempotencyKey
  });
  return jsonData(c, result);
});

interviewRoutes.post("/sessions/:id/cancel", async (c) => {
  const user = getAuthUser(c);
  const sessionId = parseUuidParam(c.req.param("id"), "id");
  const result = await cancelInterviewSession(user.id, sessionId, {
    requestId: c.get("requestId"),
    actorRole: user.role
  });
  return jsonData(c, result);
});

interviewRoutes.get("/sessions/:id/turns", async (c) => {
  const user = getAuthUser(c);
  const sessionId = parseUuidParam(c.req.param("id"), "id");
  const result = await getConversationHistory(user.id, sessionId);
  return jsonData(c, result);
});

interviewRoutes.post("/sessions/:id/turns", async (c) => {
  const user = getAuthUser(c);
  const sessionId = parseUuidParam(c.req.param("id"), "id");
  const body = await parseJsonBody(c, createTurnSchema);
  const turn = await addInterviewTurn(user.id, sessionId, body);
  return jsonData(c, { turn }, 201);
});

interviewRoutes.post("/sessions/:id/turns/:turnId/realtime-assessment", realtimeRateLimit, async (c) => {
  const user = getAuthUser(c);
  const sessionId = parseUuidParam(c.req.param("id"), "id");
  const turnId = parseUuidParam(c.req.param("turnId"), "turnId");
  const body = await parseJsonBody(c, realtimeAssessmentBodySchema);
  const cue = await requestProvisionalRealtimeCue({
    userId: user.id,
    sessionId,
    turnId,
    requestId: c.get("requestId"),
    input: body
  });
  return jsonData(c, cue);
});

interviewRoutes.post("/sessions/:id/turns/:turnId/attempts", async (c) => {
  const user = getAuthUser(c);
  const sessionId = parseUuidParam(c.req.param("id"), "id");
  const turnId = parseUuidParam(c.req.param("turnId"), "turnId");
  const body = await parseJsonBody(c, createAttemptSchema);

  const attempt = await createAttempt(user.id, sessionId, turnId, body);
  return jsonData(c, attempt, 201);
});

interviewRoutes.patch("/attempts/:attemptId/transcript", async (c) => {
  const user = getAuthUser(c);
  const attemptId = parseUuidParam(c.req.param("attemptId"), "attemptId");
  const body = await parseJsonBody(c, editTranscriptSchema);

  const attempt = await updateAttemptTranscript(user.id, attemptId, body.transcript_text);
  return jsonData(c, attempt);
});

interviewRoutes.post("/attempts/:attemptId/submit", evalRateLimit, async (c) => {
  const user = getAuthUser(c);
  const attemptId = parseUuidParam(c.req.param("attemptId"), "attemptId");
  const idempotencyKey = getIdempotencyKey(c, true) as string;
  await parseOptionalJsonBody(c, submitAttemptSchema);

  const result = await submitAttemptForEvaluation(user.id, attemptId, {
    idempotencyKey,
    requestId: c.get("requestId"),
    actorRole: user.role
  });

  return jsonData(c, result.data, result.status);
});

interviewRoutes.post("/attempts/:attemptId/retry", evalRateLimit, async (c) => {
  const user = getAuthUser(c);
  const attemptId = parseUuidParam(c.req.param("attemptId"), "attemptId");
  const idempotencyKey = getIdempotencyKey(c, false);

  const result = await retryAttemptEvaluation(user.id, attemptId, {
    idempotencyKey,
    requestId: c.get("requestId"),
    actorRole: user.role
  });

  return jsonData(c, result.data, result.status);
});

interviewRoutes.get("/attempts/:attemptId/evaluation", async (c) => {
  const user = getAuthUser(c);
  const attemptId = parseUuidParam(c.req.param("attemptId"), "attemptId");
  const result = await getAttemptEvaluationStatus(user.id, attemptId);
  return jsonData(c, result);
});

interviewRoutes.post("/sessions/:id/evaluate", evalRateLimit, async (c) => {
  const user = getAuthUser(c);
  const sessionId = parseUuidParam(c.req.param("id"), "id");
  const idempotencyKey = getIdempotencyKey(c, false);
  const body = (await parseOptionalJsonBody(c, evaluateSessionSchema)) ?? {
    request_ai_report: true
  };

  const result = await requestSessionReportEvaluation(user.id, sessionId, {
    requestId: c.get("requestId"),
    actorRole: user.role,
    requestAiReport: body.request_ai_report,
    idempotencyKey
  });

  return jsonData(c, result);
});

export default interviewRoutes;
