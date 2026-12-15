import { Hono } from "hono";

const healthRoutes = new Hono();

healthRoutes.get("/live", (c) =>
  c.json({
    status: "ok",
    service: "inkarier-backend",
    timestamp: new Date().toISOString()
  })
);

healthRoutes.get("/ready", (c) =>
  c.json({
    status: "ready",
    checks: {
      http: "ok",
      database: "not_configured",
      ai_service: "not_checked"
    }
  })
);

export default healthRoutes;
