import { Hono } from "hono";
import { env } from "../../config/env.js";
import {
  getAuthUser,
  getIdempotencyKey,
  jsonData,
  parseJsonBody,
  parseOptionalJsonBody,
  parseQueryParam,
  parseUuidParam
} from "../../lib/http.js";
import { requireAuth } from "../../middleware/auth.js";
import { requireOnboardingComplete } from "../../middleware/guards.js";
import { rateLimit } from "../../middleware/rate-limit.js";
import type { AppEnv } from "../../types/app.js";
import { generateLearningPathSchema, submitModuleAttemptSchema } from "./schemas.js";
import {
  generatePersonalizedLearningPath,
  getLearningHistory,
  getLearningOverview,
  getLearningPathModuleDetail,
  getPersonalizedLearningPath,
  submitModuleTestAttempt
} from "./service.js";

export const learningRoutes = new Hono<AppEnv>();
learningRoutes.use("/learning", requireAuth, requireOnboardingComplete);
learningRoutes.use("/learning/*", requireAuth, requireOnboardingComplete);

const aiLearningRateLimit = rateLimit({
  bucket: "learning_ai",
  limit: env.EVALUATION_RATE_LIMIT_MAX,
  windowMs: env.RATE_LIMIT_WINDOW_MS
});

learningRoutes.get("/learning/path", async (c) => {
  const user = getAuthUser(c);
  const rawTargetId = parseQueryParam(c, "target_id");
  const targetId = rawTargetId ? parseUuidParam(rawTargetId, "target_id") : undefined;
  const data = await getPersonalizedLearningPath(user.id, targetId);
  return jsonData(c, data);
});

learningRoutes.post("/learning/path/generate", aiLearningRateLimit, async (c) => {
  const user = getAuthUser(c);
  const body = (await parseOptionalJsonBody(c, generateLearningPathSchema)) ?? {
    max_modules: 3,
    questions_per_module: 3
  };
  const idempotencyKey = getIdempotencyKey(c, false);

  const result = await generatePersonalizedLearningPath(user.id, body, {
    requestId: c.get("requestId"),
    actorRole: user.role,
    idempotencyKey
  });
  return jsonData(c, result.data, result.status);
});

learningRoutes.get("/learning/path/modules/:moduleId", async (c) => {
  const user = getAuthUser(c);
  const moduleId = c.req.param("moduleId").trim();
  const rawTargetId = parseQueryParam(c, "target_id");
  const rawPathId = parseQueryParam(c, "path_id");
  const targetId = rawTargetId ? parseUuidParam(rawTargetId, "target_id") : undefined;
  const pathId = rawPathId ? parseUuidParam(rawPathId, "path_id") : undefined;
  const data = await getLearningPathModuleDetail(user.id, moduleId, { targetId, pathId });
  return jsonData(c, data);
});

learningRoutes.post(
  "/learning/path/modules/:moduleId/attempts",
  aiLearningRateLimit,
  async (c) => {
    const user = getAuthUser(c);
    const moduleId = c.req.param("moduleId").trim();
    const rawTargetId = parseQueryParam(c, "target_id");
    const rawPathId = parseQueryParam(c, "path_id");
    const targetId = rawTargetId ? parseUuidParam(rawTargetId, "target_id") : undefined;
    const pathId = rawPathId ? parseUuidParam(rawPathId, "path_id") : undefined;
    const body = await parseJsonBody(c, submitModuleAttemptSchema);
    const idempotencyKey = getIdempotencyKey(c, false);

    const result = await submitModuleTestAttempt(user.id, moduleId, body, {
      requestId: c.get("requestId"),
      actorRole: user.role,
      idempotencyKey,
      targetId,
      pathId
    });
    return jsonData(c, result.data, result.status);
  }
);

learningRoutes.get("/learning/history", async (c) => {
  const user = getAuthUser(c);
  const data = await getLearningHistory(user.id);
  return jsonData(c, data);
});

learningRoutes.get("/learning/progress", async (c) => {
  const user = getAuthUser(c);
  const overview = await getLearningOverview(user.id);
  return jsonData(c, {
    stats: overview.stats,
    continue: overview.continue,
    recent_activity: overview.recent_activity
  });
});

export default learningRoutes;
