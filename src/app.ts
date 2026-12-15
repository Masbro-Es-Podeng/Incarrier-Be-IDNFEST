import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { corsOrigins, env } from "./config/env.js";
import { requestIdMiddleware } from "./middleware/request-id.js";
import healthRoutes from "./routes/health.js";
import meRoutes from "./routes/me.js";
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
      "Idempotency-Key",
      "X-Dev-User-Id"
    ],
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    exposeHeaders: ["X-Request-Id"],
    credentials: true,
    maxAge: 600
  })
);

app.use("*", secureHeaders());
app.use("/api/*", bodyLimit({ maxSize: 1024 * 1024 }));

// Structured request logging: intentionally excludes query strings and request bodies.
app.use("*", async (c, next) => {
  const startedAt = Date.now();
  await next();

  console.info(
    JSON.stringify({
      level: "info",
      request_id: c.get("requestId"),
      method: c.req.method,
      path: new URL(c.req.url).pathname,
      status: c.res.status,
      duration_ms: Date.now() - startedAt
    })
  );
});

app.route("/health", healthRoutes);
app.route("/api/v1/me", meRoutes);

app.get("/api/v1", (c) =>
  c.json({
    service: "inkarier-backend",
    api_version: "v1",
    status: "scaffold"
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
  console.error(
    JSON.stringify({
      level: "error",
      request_id: c.get("requestId"),
      error_name: error.name
    })
  );

  return c.json(
    {
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected error occurred."
      },
      request_id: c.get("requestId")
    },
    500
  );
});

export default app;
