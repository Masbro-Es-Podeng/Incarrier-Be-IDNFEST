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
  AUTH_COOKIE_SAME_SITE: z.enum(["lax", "none", "strict"]).default("lax"),
  GOOGLE_CLIENT_ID: z.string().optional().or(z.literal("")),
  GOOGLE_CLIENT_SECRET: z.string().optional().or(z.literal("")),
  AUTH_REQUIRE_EMAIL_VERIFICATION: booleanString.optional(),
  EMAIL_DELIVERY: z.enum(["dev_outbox", "disabled"]).optional(),

  AI_SERVICE_BASE_URL: z.string().url().optional().or(z.literal("")),
  AI_SERVICE_API_KEY: z.string().optional().or(z.literal("")),
  AI_SERVICE_TIMEOUT_MS: z.coerce.number().int().positive().default(50000),
  AI_SERVICE_MAX_RETRIES: z.coerce.number().int().min(0).max(5).default(2),
  AI_SERVICE_RETRY_BASE_DELAY_MS: z.coerce.number().int().min(0).default(250),

  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(600),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(60),
  EVALUATION_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(30),
  RATE_LIMIT_STORE: z.enum(["auto", "redis", "memory"]).default("auto"),
  RATE_LIMIT_KEY_PREFIX: z.string().trim().min(1).max(40).default("inkarier"),
  REDIS_URL: z
    .string()
    .trim()
    .refine(
      (v) => v === "" || v.startsWith("redis://") || v.startsWith("rediss://"),
      "REDIS_URL must start with redis:// or rediss://"
    )
    .optional()
    .or(z.literal("")),
  REDIS_CONNECT_TIMEOUT_MS: z.coerce.number().int().min(200).max(15000).default(2000),
  REDIS_COMMAND_TIMEOUT_MS: z.coerce.number().int().min(200).max(15000).default(1500),
  TRUST_PROXY: booleanString.default(false),

  LOG_LEVEL: z.enum(["debug", "info", "warn", "error", "silent"]).default("info")
});

export function validateEnv(rawEnv: Record<string, string | undefined>) {
  const parsed = envSchema.safeParse(rawEnv);

  if (!parsed.success) {
    throw new Error(`Invalid environment configuration: ${parsed.error.message}`);
  }

  const config = parsed.data;
  const isProduction = config.NODE_ENV === "production";
  const usesHttpsAuthBase = config.AUTH_BASE_URL.startsWith("https://");

  if (config.AUTH_COOKIE_SAME_SITE === "none" && !isProduction && !usesHttpsAuthBase) {
    throw new Error(
      "AUTH_COOKIE_SAME_SITE=none requires an https:// AUTH_BASE_URL (Secure cookies)."
    );
  }

  if (config.RATE_LIMIT_STORE === "redis" && !config.REDIS_URL?.trim()) {
    throw new Error("RATE_LIMIT_STORE=redis requires REDIS_URL to be configured.");
  }

  if (isProduction && config.RATE_LIMIT_STORE === "memory") {
    throw new Error(
      "RATE_LIMIT_STORE=memory is forbidden in production (non-distributed). Configure REDIS_URL."
    );
  }

  if (isProduction) {
    if (config.AUTH_SECRET.length < 32) {
      throw new Error("AUTH_SECRET must be at least 32 characters in production.");
    }
    if (!config.AUTH_BASE_URL.startsWith("https://")) {
      throw new Error("AUTH_BASE_URL must use https:// in production.");
    }
    if (!config.GOOGLE_CLIENT_ID?.trim() || !config.GOOGLE_CLIENT_SECRET?.trim()) {
      throw new Error(
        "GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are required in production (fail-closed)."
      );
    }
    if (!config.AI_SERVICE_BASE_URL?.trim() || !config.AI_SERVICE_API_KEY?.trim()) {
      throw new Error(
        "AI_SERVICE_BASE_URL and AI_SERVICE_API_KEY are required in production (fail-closed)."
      );
    }
  }

  return {
    ...config,
    AUTH_REQUIRE_EMAIL_VERIFICATION:
      config.AUTH_REQUIRE_EMAIL_VERIFICATION ?? isProduction,
    EMAIL_DELIVERY:
      config.EMAIL_DELIVERY ?? (isProduction ? ("disabled" as const) : ("dev_outbox" as const)),
    isProduction
  };
}

export const env = validateEnv(process.env);

export const corsOrigins = env.CORS_ORIGINS.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

export const googleOAuthConfigured = Boolean(
  env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
);

export const aiServiceConfigured = Boolean(
  env.AI_SERVICE_BASE_URL?.trim() && env.AI_SERVICE_API_KEY?.trim()
);
