import { Hono } from "hono";
import { z } from "zod";
import {
  getAuthUser,
  getIdempotencyKey,
  jsonData,
  parseOptionalJsonBody,
  parseUuidParam
} from "../../lib/http.js";
import { requireAuth } from "../../middleware/auth.js";
import { requireStage } from "../../middleware/guards.js";
import type { AppEnv } from "../../types/app.js";
import {
  formatPreparationRun,
  getDashboardData,
  getPreparationRunById,
  retryPreparationRun,
  startOrReusePreparation
} from "./service.js";

const prepareBodySchema = z
  .object({
    force: z.boolean().optional(),
    simulate_fail_step: z.string().trim().min(1).max(60).optional()
  })
  .strict();

export const personalizationRoutes = new Hono<AppEnv>();
personalizationRoutes.use("*", requireAuth, requireStage("onboarding"));

personalizationRoutes.post("/prepare", async (c) => {
  const user = getAuthUser(c);
  const idempotencyKey = getIdempotencyKey(c, false);

  const body = (await parseOptionalJsonBody(c, prepareBodySchema)) ?? {};

  const result = await startOrReusePreparation(user.id, {
    idempotencyKey,
    force: body.force,
    simulateFailStep: body.simulate_fail_step,
    requestId: c.get("requestId"),
    actorRole: user.role
  });

  return jsonData(
    c,
    formatPreparationRun(result.run, result.steps, result.cached),
    result.cached ? 200 : 201
  );
});

personalizationRoutes.get("/preparation/:id", async (c) => {
  const user = getAuthUser(c);
  const runId = parseUuidParam(c.req.param("id"), "id");
  const { run, steps } = await getPreparationRunById(user.id, runId);
  return jsonData(c, formatPreparationRun(run, steps, false));
});

personalizationRoutes.post("/preparation/:id/retry", async (c) => {
  const user = getAuthUser(c);
  const runId = parseUuidParam(c.req.param("id"), "id");
  const result = await retryPreparationRun(user.id, runId, {
    requestId: c.get("requestId"),
    actorRole: user.role
  });
  return jsonData(c, {
    ...formatPreparationRun(result.run, result.steps, false),
    retried: result.retried
  });
});

export const dashboardRoutes = new Hono<AppEnv>();
dashboardRoutes.use("*", requireAuth);

dashboardRoutes.get("/", async (c) => {
  const user = getAuthUser(c);
  const dashboard = await getDashboardData(user.id);
  return jsonData(c, dashboard);
});
