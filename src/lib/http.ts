import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { z } from "zod";
import { AppError } from "./errors.js";
import type { AppEnv, AuthUser } from "../types/app.js";

export function jsonData<T>(
  c: Context<AppEnv>,
  data: T,
  status: ContentfulStatusCode = 200,
  meta: Record<string, unknown> = {}
) {
  return c.json(
    {
      data,
      meta: {
        request_id: c.get("requestId"),
        ...meta
      }
    },
    status
  );
}

export function getAuthUser(c: Context<AppEnv>): AuthUser {
  const user = c.get("authUser");
  if (!user) {
    throw new AppError("UNAUTHORIZED", 401, "Authentication is required.");
  }
  return user;
}

function formatZodIssues(error: z.ZodError): Array<{ path: string; message: string; code: string }> {
  return error.issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
    code: issue.code
  }));
}

export async function parseJsonBody<T extends z.ZodTypeAny>(
  c: Context<AppEnv>,
  schema: T
): Promise<z.infer<T>> {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    throw new AppError("VALIDATION_ERROR", 400, "Request body must be valid JSON.");
  }
  return validateWithSchema(schema, body);
}

export async function parseOptionalJsonBody<T extends z.ZodTypeAny>(
  c: Context<AppEnv>,
  schema: T
): Promise<z.infer<T> | undefined> {
  const contentType = c.req.header("content-type") ?? "";
  if (!contentType.includes("application/json")) return undefined;

  let raw: string;
  try {
    raw = await c.req.text();
  } catch {
    throw new AppError("VALIDATION_ERROR", 400, "Failed to read request body.");
  }
  if (raw.trim().length === 0) return undefined;

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    throw new AppError("VALIDATION_ERROR", 400, "Request body must be valid JSON.");
  }
  return validateWithSchema(schema, body);
}

export function validateWithSchema<T extends z.ZodTypeAny>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new AppError("VALIDATION_ERROR", 400, "The request is invalid.", {
      details: { issues: formatZodIssues(result.error) }
    });
  }
  return result.data;
}

export function parseQueryParam(
  c: Context<AppEnv>,
  name: string,
  options: { maxLength?: number } = {}
): string | undefined {
  const value = c.req.query(name);
  if (value === undefined) return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (trimmed.length > (options.maxLength ?? 200)) {
    throw new AppError("VALIDATION_ERROR", 400, `Query parameter '${name}' is too long.`);
  }
  return trimmed;
}

export function parseUuidParam(id: string, name = "id"): string {
  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuidPattern.test(id)) {
    throw new AppError("VALIDATION_ERROR", 400, `Parameter '${name}' must be a valid UUID.`);
  }
  return id;
}

export function getIdempotencyKey(c: Context<AppEnv>, required: boolean): string | null {
  const raw = c.req.header("idempotency-key")?.trim();
  if (!raw) {
    if (required) {
      throw new AppError(
        "IDEMPOTENCY_KEY_REQUIRED",
        400,
        "Idempotency-Key header is required for this request."
      );
    }
    return null;
  }
  if (raw.length > 128 || !/^[A-Za-z0-9._:-]+$/.test(raw)) {
    throw new AppError(
      "VALIDATION_ERROR",
      400,
      "Idempotency-Key must be 1-128 characters using letters, digits, '.', '_', ':' or '-'."
    );
  }
  return raw;
}
