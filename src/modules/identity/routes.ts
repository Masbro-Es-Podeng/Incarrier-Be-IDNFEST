import { Hono } from "hono";
import { getAuthUser, jsonData, parseJsonBody } from "../../lib/http.js";
import { requireAuth } from "../../middleware/auth.js";
import { getRoutingState } from "../../services/routing-state.js";
import type { AppEnv } from "../../types/app.js";
import { findProfileByUserId } from "./repository.js";
import { onboardingPatchSchema, profilePatchSchema } from "./schemas.js";
import { formatProfile, getProfileView, updateOnboarding, updateProfile } from "./service.js";

const identityRoutes = new Hono<AppEnv>();

identityRoutes.use("/me", requireAuth);
identityRoutes.use("/profile", requireAuth);
identityRoutes.use("/onboarding", requireAuth);

identityRoutes.get("/me", async (c) => {
  const user = getAuthUser(c);
  const [profileRow, routing] = await Promise.all([
    findProfileByUserId(user.id),
    getRoutingState(user.id)
  ]);

  return jsonData(c, {
    id: user.id,
    name: user.name,
    email: user.email,
    roles: [user.role],
    profile: formatProfile(profileRow, user.id),
    routing
  });
});

identityRoutes.get("/profile", async (c) => {
  const user = getAuthUser(c);
  const view = await getProfileView(user.id);
  return jsonData(c, view);
});

identityRoutes.patch("/profile", async (c) => {
  const user = getAuthUser(c);
  const body = await parseJsonBody(c, profilePatchSchema);
  await updateProfile(user.id, body);
  const view = await getProfileView(user.id);
  return jsonData(c, view);
});

identityRoutes.get("/onboarding", async (c) => {
  const user = getAuthUser(c);
  const view = await getProfileView(user.id);
  return jsonData(c, {
    onboarding_done: view.routing.onboarding_done,
    onboarding_step: view.profile.onboarding_step,
    onboarding_completed_at: view.profile.onboarding_completed_at,
    routing: view.routing
  });
});

identityRoutes.patch("/onboarding", async (c) => {
  const user = getAuthUser(c);
  const body = await parseJsonBody(c, onboardingPatchSchema);
  await updateOnboarding(user.id, body, {
    requestId: c.get("requestId"),
    actorRole: user.role
  });
  const view = await getProfileView(user.id);
  return jsonData(c, view);
});

export const profileRoutes = identityRoutes;
export default identityRoutes;
