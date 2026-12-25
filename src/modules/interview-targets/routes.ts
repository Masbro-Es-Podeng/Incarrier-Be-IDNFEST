import { Hono } from "hono";
import { getAuthUser, jsonData, parseJsonBody, parseUuidParam } from "../../lib/http.js";
import { requireAuth } from "../../middleware/auth.js";
import { requireOnboardingComplete } from "../../middleware/guards.js";
import type { AppEnv } from "../../types/app.js";
import { createInterviewTargetSchema, updateInterviewTargetSchema } from "./schemas.js";
import {
  createInterviewTarget,
  deleteInterviewTarget,
  getInterviewTarget,
  listInterviewTargets,
  updateInterviewTarget
} from "./service.js";

export const interviewTargetRoutes = new Hono<AppEnv>();
interviewTargetRoutes.use("*", requireAuth, requireOnboardingComplete);

interviewTargetRoutes.get("/", async (c) => {
  const user = getAuthUser(c);
  const result = await listInterviewTargets(user.id);
  return jsonData(c, result);
});

interviewTargetRoutes.post("/", async (c) => {
  const user = getAuthUser(c);
  const body = await parseJsonBody(c, createInterviewTargetSchema);
  const target = await createInterviewTarget(user.id, body, {
    requestId: c.get("requestId"),
    actorRole: user.role
  });
  return jsonData(c, { target }, 201);
});

interviewTargetRoutes.get("/:id", async (c) => {
  const user = getAuthUser(c);
  const targetId = parseUuidParam(c.req.param("id"), "id");
  const target = await getInterviewTarget(user.id, targetId);
  return jsonData(c, { target });
});

interviewTargetRoutes.patch("/:id", async (c) => {
  const user = getAuthUser(c);
  const targetId = parseUuidParam(c.req.param("id"), "id");
  const body = await parseJsonBody(c, updateInterviewTargetSchema);
  const target = await updateInterviewTarget(user.id, targetId, body, {
    requestId: c.get("requestId"),
    actorRole: user.role
  });
  return jsonData(c, { target });
});

interviewTargetRoutes.delete("/:id", async (c) => {
  const user = getAuthUser(c);
  const targetId = parseUuidParam(c.req.param("id"), "id");
  const result = await deleteInterviewTarget(user.id, targetId, {
    requestId: c.get("requestId"),
    actorRole: user.role
  });
  return jsonData(c, result);
});

export default interviewTargetRoutes;
