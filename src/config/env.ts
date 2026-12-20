import "dotenv/config";
import { z } from "zod";

const booleanString = z.preprocess((value) => {
  if (typeof value !== "string") return value;
  const normalized = value.trim().toLowerCase();
  if (["1", "true", "yes", "on"].includes(normalized)) return true;
  if (["0", "false", "no", "off", ""].includes(normalized)) return false;
  return value;
}, z.boolean());

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  APP_TIMEZONE: z.string().default("Asia/Jakarta"),
  CORS_ORIGINS: z.string().default("http://localhost:5173"),

  DATABASE_URL: z.string().min(1, "DATABASE_URL is required."),

  AUTH_SECRET: z.string().min(16, "AUTH_SECRET must be at least 16 characters."),
  AUTH_BASE_URL: z.string().url().default("http://localhost:3000"),
  GOOGLE_CLIENT_ID: z.string().optional().or(z.literal("")),
  GOOGLE_CLIENT_SECRET: z.string().optional().or(z.literal("")),
  AUTH_REQUIRE_EMAIL_VERIFICATION: booleanString.optional(),
  EMAIL_DELIVERY: z.enum(["dev_outbox", "disabled"]).optional(),

  AI_SERVICE_BASE_URL: z.string().url().optional().or(z.literal("")),
  AI_SERVICE_API_KEY: z.string().optional().or(z.literal("")),
  AI_SERVICE_TIMEOUT_MS: z.coerce.number().int().positive().default(30000),
  AI_SERVICE_MAX_RETRIES: z.coerce.number().int().min(0).max(5).default(2),
  AI_SERVICE_RETRY_BASE_DELAY_MS: z.coerce.number().int().min(0).default(250),

  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(600),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(60),
  EVALUATION_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(30),

  LOG_LEVEL: z.enum(["debug", "info", "warn", "error", "silent"]).default("info")
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  throw new Error(`Invalid environment configuration: ${parsed.error.message}`);
}

const config = parsed.data;
const isProduction = config.NODE_ENV === "production";

if (isProduction) {
  if (config.AUTH_SECRET.length < 32) {
    throw new Error("AUTH_SECRET must be at least 32 characters in production.");
  }
  if (!config.AUTH_BASE_URL.startsWith("https://")) {
    throw new Error("AUTH_BASE_URL must use https:// in production.");
  }
}

export const env = {
  ...config,
  AUTH_REQUIRE_EMAIL_VERIFICATION:
    config.AUTH_REQUIRE_EMAIL_VERIFICATION ?? isProduction,
  EMAIL_DELIVERY:
    config.EMAIL_DELIVERY ?? (isProduction ? ("disabled" as const) : ("dev_outbox" as const)),
  isProduction
};

export const corsOrigins = env.CORS_ORIGINS.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

export const googleOAuthConfigured = Boolean(
  env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
);

export const aiServiceConfigured = Boolean(
  env.AI_SERVICE_BASE_URL?.trim() && env.AI_SERVICE_API_KEY?.trim()
);
