import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { bearer } from "better-auth/plugins";
import { db } from "../db/client.js";
import { account, session, user, verification } from "../db/schema/auth.js";
import { corsOrigins, env, googleOAuthConfigured } from "./env.js";
import { mailer } from "../services/mailer.js";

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
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    requireEmailVerification: env.AUTH_REQUIRE_EMAIL_VERIFICATION,
    sendResetPassword: async ({ user: authUser, url }) => {
      mailer.sendPasswordReset(authUser.email, url);
    }
  },
  emailVerification: {
    sendOnSignUp: true,
    sendVerificationEmail: async ({ user: authUser, url }) => {
      mailer.sendEmailVerification(authUser.email, url);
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
  plugins: [bearer()],
  advanced: {
    cookiePrefix: "inkarier"
  }
});

export type AuthSession = Awaited<ReturnType<typeof auth.api.getSession>>;
