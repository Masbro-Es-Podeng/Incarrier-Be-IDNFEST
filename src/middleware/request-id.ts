import { randomUUID } from "node:crypto";
import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "../types/app.js";

export const requestIdMiddleware: MiddlewareHandler<AppEnv> = async (c, next) => {
  const incoming = c.req.header("x-request-id");
  const safeIncoming =
    incoming && /^[A-Za-z0-9._:-]{1,100}$/.test(incoming) ? incoming : undefined;
  const requestId = safeIncoming ?? randomUUID();

  c.set("requestId", requestId);
  await next();
  c.header("X-Request-Id", requestId);
};
