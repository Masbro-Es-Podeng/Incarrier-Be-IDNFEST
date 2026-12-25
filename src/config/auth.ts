import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "../db/client.js";
import { account, session, user, verification } from "../db/schema/auth.js";
import { corsOrigins, env, googleOAuthConfigured } from "./env.js";

const useSecureCookies = env.isProduction || env.AUTH_BASE_URL.startsWith("https://");

export const authSecurityConfig = {
  emailAndPasswordEnabled: false,
  bearerPluginEnabled: false,
  googleOAuthConfigured,
  useSecureCookies,
  cookieHttpOnly: true,
  cookieSameSite: env.AUTH_COOKIE_SAME_SITE,
  cookiePrefix: "inkarier",
  sessionExpiresInSeconds: 60 * 60 * 24 * 7,
  sessionUpdateAgeSeconds: 60 * 60 * 24,
  trustedOrigins: corsOrigins
} as const;

export const auth = betterAuth({
  secret: env.AUTH_SECRET,
  baseURL: env.AUTH_BASE_URL,
  trustedOrigins: corsOrigins,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { user, session, account, verification }
  }),
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "user",
        input: false
      }
    }
  },
  session: {
    expiresIn: authSecurityConfig.sessionExpiresInSeconds,
    updateAge: authSecurityConfig.sessionUpdateAgeSeconds
  },
  emailAndPassword: {
    enabled: false
  },
  account: {
    accountLinking: {
      enabled: true,
      disableImplicitLinking: true,
      allowDifferentEmails: false
    }
  },
  socialProviders: googleOAuthConfigured
    ? {
        google: {
          clientId: env.GOOGLE_CLIENT_ID as string,
          clientSecret: env.GOOGLE_CLIENT_SECRET as string
        }
      }
    : {},
  plugins: [],
  advanced: {
    cookiePrefix: authSecurityConfig.cookiePrefix,
    useSecureCookies,
    defaultCookieAttributes: {
      httpOnly: true,
      secure: useSecureCookies,
      sameSite: env.AUTH_COOKIE_SAME_SITE,
      path: "/"
    }
  }
});

export type AuthSession = Awaited<ReturnType<typeof auth.api.getSession>>;
