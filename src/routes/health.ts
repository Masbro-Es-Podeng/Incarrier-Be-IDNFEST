import { Hono } from "hono";
import { env } from "../config/env.js";
import { checkDatabase } from "../db/client.js";
import { getSharedRateLimitStore } from "../middleware/rate-limit.js";

const healthRoutes = new Hono();

healthRoutes.get("/live", (c) =>
  c.json({
    status: "ok",
    service: "inkarier-backend",
    timestamp: new Date().toISOString()
  })
);

healthRoutes.get("/ready", async (c) => {
  let database: "ok" | "unavailable" = "ok";
  try {
    const ok = await checkDatabase();
    database = ok ? "ok" : "unavailable";
  } catch {
    database = "unavailable";
  }

  const rlStore = getSharedRateLimitStore();
  let rateLimiter: "redis_ok" | "redis_unavailable" | "memory_dev_only" =
    rlStore.mode === "memory" ? "memory_dev_only" : "redis_ok";
  if (rlStore.mode === "redis") {
    const ok = await rlStore.ping().catch(() => false);
    rateLimiter = ok ? "redis_ok" : "redis_unavailable";
  }

  const aiBase = (process.env.AI_SERVICE_BASE_URL ?? env.AI_SERVICE_BASE_URL ?? "").trim();
  const aiKey = (process.env.AI_SERVICE_API_KEY ?? env.AI_SERVICE_API_KEY ?? "").trim();
  let aiService: "ok" | "unreachable" | "not_configured" =
    aiBase && aiKey ? "unreachable" : "not_configured";
  if (aiBase && aiKey) {
    try {
      const res = await fetch(new URL("/health", aiBase), {
        method: "GET",
        signal: AbortSignal.timeout(2000)
      });
      aiService = res.ok ? "ok" : "unreachable";
    } catch {
      aiService = "unreachable";
    }
  }

  const ready = database === "ok" && rateLimiter !== "redis_unavailable";

  return c.json(
    {
      status: ready ? "ready" : "not_ready",
      checks: {
        http: "ok",
        database,
        rate_limiter: rateLimiter,
        ai_service: aiService,
        email_delivery: env.EMAIL_DELIVERY
      }
    },
    ready ? 200 : 503
  );
});

export default healthRoutes;
