import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { ZodError } from "zod";
import { auth } from "./config/auth.js";
import { corsOrigins, env } from "./config/env.js";
import { AppError, isAppError } from "./lib/errors.js";
import { requestIdMiddleware } from "./middleware/request-id.js";
import { rateLimit } from "./middleware/rate-limit.js";
import { logger } from "./observability/logger.js";
import { getDevOutbox } from "./services/mailer.js";
import healthRoutes from "./routes/health.js";
import { profileRoutes } from "./modules/identity/routes.js";
import { consentRoutes } from "./modules/consent/routes.js";
import { riasecRoutes } from "./modules/riasec/routes.js";
import { dashboardRoutes, personalizationRoutes } from "./modules/personalization/routes.js";
import { careerRoutes } from "./modules/career/routes.js";
import { skillsRoutes } from "./modules/skills/routes.js";
import { roadmapRoutes } from "./modules/roadmap/routes.js";
import { learningRoutes } from "./modules/learning/routes.js";
import { interviewRoutes } from "./modules/interview/routes.js";
import { reportRoutes } from "./modules/reports/routes.js";
import { progressRoutes } from "./modules/progress/routes.js";
import { settingsRoutes } from "./modules/settings/routes.js";
import { privacyRoutes } from "./modules/privacy/routes.js";
import { adminRoutes } from "./modules/admin/routes.js";
import type { AppEnv } from "./types/app.js";

const app = new Hono<AppEnv>();

app.use("*", requestIdMiddleware);

app.use(
  "*",
  cors({
    origin: (origin) => (corsOrigins.includes(origin) ? origin : undefined),
    allowHeaders: [
      "Content-Type",
      "Authorization",
      "X-Request-Id",
      "Idempotency-Key"
    ],
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    exposeHeaders: [
      "X-Request-Id",
      "Retry-After",
      "X-RateLimit-Limit",
      "X-RateLimit-Remaining",
      "set-auth-token"
    ],
    credentials: true,
    maxAge: 600
  })
);

app.use("*", secureHeaders());
app.use("/api/*", bodyLimit({ maxSize: 1024 * 1024 }));

app.use(
  "/api/*",
  rateLimit({
    bucket: "api",
    limit: env.RATE_LIMIT_MAX,
    windowMs: env.RATE_LIMIT_WINDOW_MS
  })
);

app.use(
  "/api/auth/*",
  rateLimit({
    bucket: "auth",
    limit: env.AUTH_RATE_LIMIT_MAX,
    windowMs: env.RATE_LIMIT_WINDOW_MS
  })
);

// Structured request logging: intentionally excludes query strings and request bodies.
app.use("*", async (c, next) => {
  const startedAt = Date.now();
  await next();
  logger.info("http_request", {
    request_id: c.get("requestId"),
    method: c.req.method,
    path: new URL(c.req.url).pathname,
    status: c.res.status,
    duration_ms: Date.now() - startedAt
  });
  c.header("X-Request-Id", c.get("requestId"));
});

app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));

app.route("/health", healthRoutes);
app.route("/api/v1", profileRoutes);
app.route("/api/v1/consents", consentRoutes);
app.route("/api/v1/assessments/riasec", riasecRoutes);
app.route("/api/v1/personalization", personalizationRoutes);
app.route("/api/v1/dashboard", dashboardRoutes);
app.route("/api/v1", careerRoutes);
app.route("/api/v1", skillsRoutes);
app.route("/api/v1", roadmapRoutes);
app.route("/api/v1", learningRoutes);
app.route("/api/v1/interview", interviewRoutes);
app.route("/api/v1", reportRoutes);
app.route("/api/v1", progressRoutes);
app.route("/api/v1", settingsRoutes);
app.route("/api/v1", privacyRoutes);
app.route("/api/v1/admin", adminRoutes);

if (!env.isProduction) {
  app.get("/api/v1/dev/outbox", (c) =>
    c.json({
      data: getDevOutbox(),
      meta: { request_id: c.get("requestId") }
    })
  );
}

app.get("/api/v1", (c) =>
  c.json({
    data: {
      service: "inkarier-backend",
      api_version: "v1",
      status: "ok"
    },
    meta: { request_id: c.get("requestId") }
  })
);

app.notFound((c) =>
  c.json(
    {
      error: {
        code: "NOT_FOUND",
        message: "The requested route does not exist."
      },
      request_id: c.get("requestId")
    },
    404
  )
);

app.onError((error, c) => {
  const requestId = c.get("requestId");

  if (isAppError(error)) {
    return c.json(
      {
        error: {
          code: error.code,
          message: error.message,
          retryable: error.retryable,
          ...(error.details !== undefined ? { details: error.details } : {})
        },
        request_id: requestId
      },
      error.status as 400
    );
  }

  if (error instanceof HTTPException) {
    const status = error.status;
    const code = status === 413 ? "PAYLOAD_TOO_LARGE" : "HTTP_ERROR";
    return c.json(
      {
        error: {
          code,
          message: status === 413 ? "Request body is too large." : error.message || "Request failed."
        },
        request_id: requestId
      },
      status
    );
  }

  if (error instanceof ZodError) {
    return c.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "The request is invalid.",
          details: {
            issues: error.issues.map((issue) => ({
              path: issue.path.join("."),
              message: issue.message,
              code: issue.code
            }))
          }
        },
        request_id: requestId
      },
      400
    );
  }

  logger.error("unhandled_error", {
    request_id: requestId,
    error_name: error instanceof Error ? error.name : "unknown",
    error_message: error instanceof Error ? error.message : "unknown"
  });

  return c.json(
    {
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected error occurred."
      },
      request_id: requestId
    },
    500
  );
});

export { AppError };
export default app;
