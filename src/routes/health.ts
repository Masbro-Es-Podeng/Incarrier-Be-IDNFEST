import { Hono } from "hono";
import { env } from "../config/env.js";
import { checkDatabase } from "../db/client.js";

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

  const aiConfigured = Boolean(env.AI_SERVICE_BASE_URL && env.AI_SERVICE_API_KEY);
  const ready = database === "ok";

  return c.json(
    {
      status: ready ? "ready" : "not_ready",
      checks: {
        http: "ok",
        database,
        ai_service: aiConfigured ? "configured" : "not_configured",
        email_delivery: env.EMAIL_DELIVERY
      }
    },
    ready ? 200 : 503
  );
});

export default healthRoutes;
