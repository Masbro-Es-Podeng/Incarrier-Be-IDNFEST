import { Hono } from "hono";
import { z } from "zod";
import { getAuthUser, getIdempotencyKey, jsonData, parseUuidParam } from "../../lib/http.js";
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
personalizationRoutes.use("*", requireAuth, requireStage("riasec"));

personalizationRoutes.post("/prepare", async (c) => {
  const user = getAuthUser(c);
  const idempotencyKey = getIdempotencyKey(c, false);

  let body: z.infer<typeof prepareBodySchema> = {};
  const contentType = c.req.header("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const raw = await c.req.text();
    if (raw.trim().length > 0) {
      const parsed = prepareBodySchema.safeParse(JSON.parse(raw));
      if (parsed.success) body = parsed.data;
    }
  }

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
