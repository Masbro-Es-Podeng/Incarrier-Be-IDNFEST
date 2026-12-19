import type { MiddlewareHandler } from "hono";
import { AppError } from "../lib/errors.js";
import type { AppEnv } from "../types/app.js";
import { getRoutingState } from "../services/routing-state.js";

type Stage = "onboarding";

export function requireStage(_stage: Stage): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const user = c.get("authUser");
    if (!user) {
      throw new AppError("UNAUTHORIZED", 401, "Authentication is required.");
    }

    const state = await getRoutingState(user.id);
    if (!state.onboarding_done) {
      throw new AppError("ONBOARDING_REQUIRED", 403, "Complete onboarding before using this feature.", {
        details: { routing: state }
      });
    }

    await next();
  };
}
