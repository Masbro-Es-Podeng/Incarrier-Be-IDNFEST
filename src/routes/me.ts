import { Hono } from "hono";
import { requireAuth } from "../middleware/auth.js";
import type { AppEnv } from "../types/app.js";

const meRoutes = new Hono<AppEnv>();

meRoutes.get("/", requireAuth, (c) => {
  const user = c.get("authUser");

  return c.json({
    data: {
      id: user.sub,
      email: user.email ?? null,
      roles: user.roles ?? []
    },
    meta: {
      request_id: c.get("requestId")
    }
  });
});

export default meRoutes;
