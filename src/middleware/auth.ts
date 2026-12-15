import type { MiddlewareHandler } from "hono";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { env } from "../config/env.js";
import type { AppEnv, AuthUser } from "../types/app.js";

const jwksCache = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

function unauthorized(c: Parameters<MiddlewareHandler<AppEnv>>[0]) {
  return c.json(
    {
      error: {
        code: "UNAUTHORIZED",
        message: "Authentication is required or the access token is invalid."
      },
      request_id: c.get("requestId")
    },
    401
  );
}

export const requireAuth: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (env.AUTH_MODE === "dev") {
    const userId = c.req.header("x-dev-user-id");

    if (!userId || !/^[A-Za-z0-9._:-]{1,128}$/.test(userId)) {
      return unauthorized(c);
    }

    c.set("authUser", { sub: userId, roles: ["developer"] });
    await next();
    return;
  }

  const authorization = c.req.header("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return unauthorized(c);
  }

  const token = authorization.slice("Bearer ".length).trim();
  if (!token) return unauthorized(c);

  try {
    const jwksUrl = env.AUTH_JWKS_URL as string;
    let jwks = jwksCache.get(jwksUrl);

    if (!jwks) {
      jwks = createRemoteJWKSet(new URL(jwksUrl));
      jwksCache.set(jwksUrl, jwks);
    }

    const { payload } = await jwtVerify(token, jwks, {
      issuer: env.AUTH_ISSUER,
      audience: env.AUTH_AUDIENCE
    });

    if (!payload.sub) return unauthorized(c);

    const roles = Array.isArray(payload.roles)
      ? payload.roles.filter((role): role is string => typeof role === "string")
      : [];

    const user: AuthUser = {
      sub: payload.sub,
      ...(typeof payload.email === "string" ? { email: payload.email } : {}),
      roles
    };

    c.set("authUser", user);
    await next();
  } catch {
    return unauthorized(c);
  }
};
