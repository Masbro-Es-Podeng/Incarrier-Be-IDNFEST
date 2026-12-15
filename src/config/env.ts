import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  CORS_ORIGINS: z.string().default("http://localhost:5173"),
  AUTH_MODE: z.enum(["dev", "jwt"]).default("dev"),
  AUTH_JWKS_URL: z.string().url().optional().or(z.literal("")),
  AUTH_ISSUER: z.string().optional(),
  AUTH_AUDIENCE: z.string().optional(),
  AI_SERVICE_BASE_URL: z.string().url().default("http://localhost:8000"),
  AI_SERVICE_API_KEY: z.string().optional(),
  AI_SERVICE_TIMEOUT_MS: z.coerce.number().int().positive().default(30000)
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  throw new Error(`Invalid environment configuration: ${parsed.error.message}`);
}

const config = parsed.data;

if (config.NODE_ENV === "production" && config.AUTH_MODE !== "jwt") {
  throw new Error("AUTH_MODE=jwt is required when NODE_ENV=production.");
}

if (
  config.AUTH_MODE === "jwt" &&
  (!config.AUTH_JWKS_URL || !config.AUTH_ISSUER || !config.AUTH_AUDIENCE)
) {
  throw new Error(
    "AUTH_JWKS_URL, AUTH_ISSUER, and AUTH_AUDIENCE are required when AUTH_MODE=jwt."
  );
}

export const env = config;

export const corsOrigins = env.CORS_ORIGINS
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
