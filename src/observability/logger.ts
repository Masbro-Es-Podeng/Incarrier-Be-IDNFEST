import { env } from "../config/env.js";

type LogLevel = "debug" | "info" | "warn" | "error" | "silent";

const levelWeight: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
  silent: 99
};

// Any key containing one of these fragments is redacted before logging.
const SENSITIVE_KEY_PATTERN =
  /transcript|password|token|cookie|authorization|secret|api_?key|email|quote|stt_?confidence|verification|job_?description/i;

function redactValue(value: unknown, depth: number): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === "string") return value.length > 500 ? `${value.slice(0, 500)}...[truncated]` : value;
  if (typeof value === "number" || typeof value === "boolean") return value;
  if (value instanceof Error) return { name: value.name };
  if (depth > 3) return "[depth-limit]";
  if (Array.isArray(value)) return value.slice(0, 20).map((item) => redactValue(item, depth + 1));
  if (typeof value === "object") {
    const output: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      output[key] = SENSITIVE_KEY_PATTERN.test(key)
        ? "[REDACTED]"
        : redactValue(entry, depth + 1);
    }
    return output;
  }
  return "[unloggable]";
}

function emit(level: Exclude<LogLevel, "silent">, message: string, fields?: Record<string, unknown>): void {
  if (levelWeight[level] < levelWeight[env.LOG_LEVEL as LogLevel]) return;
  const payload: Record<string, unknown> = {
    level,
    time: new Date().toISOString(),
    message,
    ...(fields ? (redactValue(fields, 0) as Record<string, unknown>) : {})
  };
  const line = JSON.stringify(payload);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.info(line);
}

export const logger = {
  debug: (message: string, fields?: Record<string, unknown>) => emit("debug", message, fields),
  info: (message: string, fields?: Record<string, unknown>) => emit("info", message, fields),
  warn: (message: string, fields?: Record<string, unknown>) => emit("warn", message, fields),
  error: (message: string, fields?: Record<string, unknown>) => emit("error", message, fields)
};
