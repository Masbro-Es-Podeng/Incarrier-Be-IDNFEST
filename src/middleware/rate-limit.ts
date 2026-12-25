import { createHash } from "node:crypto";
import { Redis } from "ioredis";
import type { Context, MiddlewareHandler } from "hono";
import { env } from "../config/env.js";
import { AppError } from "../lib/errors.js";
import { logger } from "../observability/logger.js";
import type { AppEnv } from "../types/app.js";

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

export interface RateLimitStore {
  readonly mode: "redis" | "memory";
  consume(key: string, limit: number, windowMs: number): Promise<RateLimitResult>;
  ping(): Promise<boolean>;
  close(): Promise<void>;
}

export type RateLimitOptions = {
  bucket: string;
  limit: number;
  windowMs: number;
  /**
   * When true (default for high-cost/sensitive routes), a Redis outage fails closed
   * with 503 RATE_LIMIT_BACKEND_UNAVAILABLE instead of silently disabling protection.
   */
  failClosedOnStoreError?: boolean;
  store?: RateLimitStore;
  trustProxy?: boolean;
  keyPrefix?: string;
  envName?: string;
  identify?: (c: Context<AppEnv>) => string;
};

/**
 * Centralized route rate-limit policy table (units: requests per windowMs).
 */
export const RATE_LIMIT_POLICIES = {
  api: { limit: env.RATE_LIMIT_MAX, windowMs: env.RATE_LIMIT_WINDOW_MS, failClosed: false },
  auth: { limit: env.AUTH_RATE_LIMIT_MAX, windowMs: env.RATE_LIMIT_WINDOW_MS, failClosed: true },
  evaluation: {
    limit: env.EVALUATION_RATE_LIMIT_MAX,
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    failClosed: true
  },
  ai_coaching: {
    limit: env.EVALUATION_RATE_LIMIT_MAX,
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    failClosed: true
  },
  realtime_assessment: {
    limit: Math.max(env.EVALUATION_RATE_LIMIT_MAX, 30),
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    failClosed: true
  },
  learning_path: {
    limit: env.EVALUATION_RATE_LIMIT_MAX,
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    failClosed: true
  }
} as const;

const HIGH_COST_BUCKETS = new Set([
  "auth",
  "evaluation",
  "ai_coaching",
  "realtime_assessment",
  "learning_path"
]);

type Entry = { timestamps: number[] };

/**
 * Explicit non-distributed in-memory sliding-window limiter.
 * Strictly for local development and automated test mode — never production distributed protection.
 */
export class SlidingWindowRateLimiter {
  private readonly entries = new Map<string, Entry>();
  private lastSweep = Date.now();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
    private readonly now: () => number = () => Date.now()
  ) {}

  check(key: string, limitOverride?: number, windowMsOverride?: number): RateLimitResult {
    const limit = limitOverride ?? this.limit;
    const windowMs = windowMsOverride ?? this.windowMs;
    const now = this.now();
    this.sweep(now, windowMs);

    const entry = this.entries.get(key) ?? { timestamps: [] };
    const cutoff = now - windowMs;
    entry.timestamps = entry.timestamps.filter((timestamp) => timestamp > cutoff);

    if (entry.timestamps.length >= limit) {
      const oldest = entry.timestamps[0] ?? now;
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil((oldest + windowMs - now) / 1000))
      };
    }

    entry.timestamps.push(now);
    this.entries.set(key, entry);
    return {
      allowed: true,
      remaining: Math.max(0, limit - entry.timestamps.length),
      retryAfterSeconds: 0
    };
  }

  reset(): void {
    this.entries.clear();
  }

  private sweep(now: number, windowMs: number): void {
    if (now - this.lastSweep < windowMs) return;
    this.lastSweep = now;
    const cutoff = now - windowMs;
    for (const [key, entry] of this.entries) {
      if (
        entry.timestamps.length === 0 ||
        entry.timestamps[entry.timestamps.length - 1]! <= cutoff
      ) {
        this.entries.delete(key);
      }
    }
  }
}

export class MemoryRateLimitStore implements RateLimitStore {
  readonly mode = "memory" as const;
  private readonly limiter: SlidingWindowRateLimiter;

  constructor(now: () => number = () => Date.now()) {
    this.limiter = new SlidingWindowRateLimiter(100, 60_000, now);
  }

  async consume(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
    return this.limiter.check(key, limit, windowMs);
  }

  async ping(): Promise<boolean> {
    return true;
  }

  async close(): Promise<void> {
    this.limiter.reset();
  }
}

// Atomic sliding-window Lua script executed server-side in Redis.
// Returns { allowed (1|0), remaining, retryAfterMs }.
const SLIDING_WINDOW_LUA = `
local key = KEYS[1]
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
local member = ARGV[4]

redis.call('ZREMRANGEBYSCORE', key, '-inf', now - window)
local current = redis.call('ZCARD', key)
if current >= limit then
  local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
  local retryMs = window
  if oldest[2] then
    retryMs = math.max(1, (tonumber(oldest[2]) + window) - now)
  end
  return {0, 0, retryMs}
end

redis.call('ZADD', key, now, member)
redis.call('PEXPIRE', key, window)
return {1, math.max(0, limit - current - 1), 0}
`;

export class RedisRateLimitStore implements RateLimitStore {
  readonly mode = "redis" as const;
  private readonly client: Redis;
  private readonly connectTimeoutMs: number;
  private seq = 0;

  constructor(
    redisUrl: string,
    options: {
      connectTimeoutMs?: number;
      commandTimeoutMs?: number;
    } = {}
  ) {
    this.connectTimeoutMs = options.connectTimeoutMs ?? env.REDIS_CONNECT_TIMEOUT_MS;
    const commandTimeout = options.commandTimeoutMs ?? env.REDIS_COMMAND_TIMEOUT_MS;
    this.client = new Redis(redisUrl, {
      connectTimeout: this.connectTimeoutMs,
      commandTimeout,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      lazyConnect: true,
      retryStrategy: (times) => (times <= 2 ? Math.min(times * 100, 500) : null)
    });
    // Suppress unhandled error events; failures are caught per command with safe logging.
    this.client.on("error", (err) => {
      logger.warn("redis_rate_limit_error", { error_name: err.name });
    });
  }

  private async ensureConnected(): Promise<void> {
    if (this.client.status === "ready") return;
    if (this.client.status === "wait") {
      await this.client.connect();
      return;
    }
    if (this.client.status === "connecting" || this.client.status === "connect") {
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => {
          cleanup();
          reject(new Error("Redis connection timeout"));
        }, this.connectTimeoutMs);
        const onReady = () => {
          cleanup();
          resolve();
        };
        const onError = (err: Error) => {
          cleanup();
          reject(err);
        };
        const cleanup = () => {
          clearTimeout(timer);
          this.client.off("ready", onReady);
          this.client.off("error", onError);
        };
        this.client.once("ready", onReady);
        this.client.once("error", onError);
      });
    }
  }

  async consume(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
    await this.ensureConnected();
    const now = Date.now();
    this.seq += 1;
    const member = `${now}-${this.seq}-${Math.random().toString(36).slice(2, 8)}`;

    const raw = (await this.client.eval(
      SLIDING_WINDOW_LUA,
      1,
      key,
      String(now),
      String(windowMs),
      String(limit),
      member
    )) as [number | string, number | string, number | string];

    const allowed = Number(raw[0]) === 1;
    const remaining = Math.max(0, Number(raw[1] ?? 0));
    const retryAfterMs = Math.max(0, Number(raw[2] ?? 0));

    return {
      allowed,
      remaining,
      retryAfterSeconds: allowed ? 0 : Math.max(1, Math.ceil(retryAfterMs / 1000))
    };
  }

  async ping(): Promise<boolean> {
    try {
      await this.ensureConnected();
      const pong = await this.client.ping();
      return pong === "PONG";
    } catch {
      return false;
    }
  }

  async close(): Promise<void> {
    try {
      await this.client.quit();
    } catch {
      this.client.disconnect();
    }
  }
}

let sharedStore: RateLimitStore | null = null;

export function getSharedRateLimitStore(): RateLimitStore {
  if (sharedStore) return sharedStore;
  const redisUrl = env.REDIS_URL?.trim();
  const wantsRedis = env.RATE_LIMIT_STORE === "redis" || (env.RATE_LIMIT_STORE === "auto" && Boolean(redisUrl));
  if (wantsRedis && redisUrl) {
    sharedStore = new RedisRateLimitStore(redisUrl);
  } else {
    sharedStore = new MemoryRateLimitStore();
  }
  return sharedStore;
}

export async function closeRateLimiter(): Promise<void> {
  if (!sharedStore) return;
  const toClose = sharedStore;
  sharedStore = null;
  await toClose.close();
}

export function hashIdentityForRateLimitKey(rawIdentity: string): string {
  return createHash("sha256").update(rawIdentity).digest("hex").slice(0, 24);
}

/**
 * Extracts a safe rate-limit identity:
 * - Authenticated users: server-derived user.id (isolated per account).
 * - Anonymous requests: honors X-Forwarded-For / X-Real-IP ONLY when trustProxy is explicitly enabled.
 */
export function resolveRateLimitIdentity(
  c: Context<AppEnv>,
  trustProxy: boolean = env.TRUST_PROXY
): string {
  const user = c.get("authUser");
  if (user?.id) {
    return `user:${user.id}`;
  }

  if (trustProxy) {
    const forwarded = c.req.header("x-forwarded-for");
    if (forwarded) {
      const first = forwarded.split(",")[0]?.trim();
      if (first) return `ip:${first}`;
    }
    const realIp = c.req.header("x-real-ip")?.trim();
    if (realIp) return `ip:${realIp}`;
  }

  return "ip:direct-untrusted";
}

export function buildRateLimitKey(params: {
  keyPrefix: string;
  envName: string;
  bucket: string;
  rawIdentity: string;
}): string {
  const hashed = hashIdentityForRateLimitKey(params.rawIdentity);
  return `${params.keyPrefix}:${params.envName}:rl:${params.bucket}:${hashed}`;
}

export function rateLimit(options: RateLimitOptions): MiddlewareHandler<AppEnv> {
  const store = options.store ?? getSharedRateLimitStore();
  const trustProxy = options.trustProxy ?? env.TRUST_PROXY;
  const keyPrefix = options.keyPrefix ?? env.RATE_LIMIT_KEY_PREFIX;
  const envName = options.envName ?? env.NODE_ENV;
  const failClosed =
    options.failClosedOnStoreError ?? HIGH_COST_BUCKETS.has(options.bucket);
  const identify =
    options.identify ?? ((c: Context<AppEnv>) => resolveRateLimitIdentity(c, trustProxy));

  return async (c, next) => {
    const rawIdentity = identify(c);
    const key = buildRateLimitKey({
      keyPrefix,
      envName,
      bucket: options.bucket,
      rawIdentity
    });

    let result: RateLimitResult;
    try {
      result = await store.consume(key, options.limit, options.windowMs);
    } catch (error) {
      logger.error("rate_limit_store_unavailable", {
        request_id: c.get("requestId"),
        bucket: options.bucket,
        store_mode: store.mode,
        fail_closed: failClosed,
        error_name: error instanceof Error ? error.name : "UnknownError"
      });

      if (failClosed) {
        c.header("Retry-After", "5");
        throw new AppError(
          "RATE_LIMIT_BACKEND_UNAVAILABLE",
          503,
          "Rate limiting service is temporarily unavailable. Please retry shortly.",
          { retryable: true }
        );
      }

      // Low-cost routes explicitly configured fail-open proceed safely without leaking Redis details.
      await next();
      return;
    }

    c.header("X-RateLimit-Limit", String(options.limit));
    c.header("X-RateLimit-Remaining", String(result.remaining));

    if (!result.allowed) {
      c.header("Retry-After", String(result.retryAfterSeconds));
      throw new AppError(
        "RATE_LIMITED",
        429,
        "Too many requests. Please try again later.",
        { retryable: true, details: { retry_after_seconds: result.retryAfterSeconds } }
      );
    }

    await next();
  };
}
