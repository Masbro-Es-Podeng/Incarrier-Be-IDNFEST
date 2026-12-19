import type { MiddlewareHandler } from "hono";
import { AppError } from "../lib/errors.js";
import type { AppEnv } from "../types/app.js";
import { getRoutingState } from "../services/routing-state.js";

type Stage = "onboarding" | "riasec" | "preparation";

const errorByStage: Record<Stage, { code: string; message: string }> = {
  onboarding: {
    code: "ONBOARDING_REQUIRED",
    message: "Complete onboarding before using this feature."
  },
  riasec: {
    code: "RIASEC_REQUIRED",
    message: "Complete the RIASEC assessment before using this feature."
  },
  preparation: {
    code: "PREPARATION_REQUIRED",
    message: "Complete personalization and preparation before using this feature."
  }
};

export function requireStage(stage: Stage): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const user = c.get("authUser");
    if (!user) {
      throw new AppError("UNAUTHORIZED", 401, "Authentication is required.");
    }

    const state = await getRoutingState(user.id);
    const satisfied =
      stage === "onboarding"
        ? state.onboarding_done
        : stage === "riasec"
          ? state.onboarding_done && state.riasec_done
          : state.onboarding_done && state.riasec_done && state.preparation_done;

    if (!satisfied) {
      const error = errorByStage[stage];
      throw new AppError(error.code, 403, error.message, {
        details: { routing: state }
      });
    }

    await next();
  };
}
