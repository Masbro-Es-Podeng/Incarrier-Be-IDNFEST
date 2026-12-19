import type { MiddlewareHandler } from "hono";
import { auth } from "../config/auth.js";
import { AppError } from "../lib/errors.js";
import type { AppEnv, UserRole } from "../types/app.js";

function normalizeRole(role: unknown): UserRole {
  if (role === "admin" || role === "editor" || role === "user") return role;
  return "user";
}

export const requireAuth: MiddlewareHandler<AppEnv> = async (c, next) => {
  let resolved: Awaited<ReturnType<typeof auth.api.getSession>> = null;
  try {
    resolved = await auth.api.getSession({ headers: c.req.raw.headers });
  } catch {
    resolved = null;
  }

  if (!resolved) {
    throw new AppError(
      "UNAUTHORIZED",
      401,
      "Authentication is required or the session is invalid."
    );
  }

  const roleValue = (resolved.user as { role?: unknown }).role;
  c.set("authUser", {
    id: resolved.user.id,
    email: resolved.user.email,
    name: resolved.user.name,
    role: normalizeRole(roleValue),
    sessionId: resolved.session.id
  });

  await next();
};

export function requireRole(...allowed: UserRole[]): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const user = c.get("authUser");
    if (!user) {
      throw new AppError("UNAUTHORIZED", 401, "Authentication is required.");
    }
    if (!allowed.includes(user.role)) {
      throw new AppError("FORBIDDEN", 403, "You do not have permission to perform this action.");
    }
    await next();
  };
}
