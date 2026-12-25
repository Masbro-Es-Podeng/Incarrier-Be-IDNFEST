import type { MiddlewareHandler } from "hono";
import { AppError } from "../lib/errors.js";
import type { AppEnv } from "../types/app.js";
import { getRoutingState } from "../services/routing-state.js";

/**
 * Enforces that an authenticated user has completed onboarding before accessing
 * core domain routes (targets, interviews, learning paths, reports, progress).
 * Must be mounted after `requireAuth`.
 */
export const requireOnboardingComplete: MiddlewareHandler<AppEnv> = async (c, next) => {
  const user = c.get("authUser");
  if (!user) {
    throw new AppError("UNAUTHORIZED", 401, "Authentication is required.");
  }

  const state = await getRoutingState(user.id);
  if (!state.onboarding_done) {
    throw new AppError(
      "ONBOARDING_REQUIRED",
      403,
      "Complete onboarding before using this feature.",
      {
        details: { routing: state }
      }
    );
  }

  await next();
};

type Stage = "onboarding";

/** @deprecated Use `requireOnboardingComplete` directly. */
export function requireStage(_stage: Stage): MiddlewareHandler<AppEnv> {
  return requireOnboardingComplete;
}
