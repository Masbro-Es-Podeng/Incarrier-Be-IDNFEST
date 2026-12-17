import type { Context, MiddlewareHandler } from "hono";
import type { AppEnv } from "../types/app.js";
import { AppError } from "../lib/errors.js";

type RateLimitOptions = {
  bucket: string;
  limit: number;
  windowMs: number;
  identify?: (c: Context<AppEnv>) => string;
};

type Entry = { timestamps: number[] };

export class SlidingWindowRateLimiter {
  private readonly entries = new Map<string, Entry>();
  private lastSweep = Date.now();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
    private readonly now: () => number = () => Date.now()
  ) {}

  check(key: string): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
    const now = this.now();
    this.sweep(now);

    const entry = this.entries.get(key) ?? { timestamps: [] };
    const cutoff = now - this.windowMs;
    entry.timestamps = entry.timestamps.filter((timestamp) => timestamp > cutoff);

    if (entry.timestamps.length >= this.limit) {
      const oldest = entry.timestamps[0] ?? now;
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil((oldest + this.windowMs - now) / 1000))
      };
    }

    entry.timestamps.push(now);
    this.entries.set(key, entry);
    return {
      allowed: true,
      remaining: Math.max(0, this.limit - entry.timestamps.length),
      retryAfterSeconds: 0
    };
  }

  reset(): void {
    this.entries.clear();
  }

  private sweep(now: number): void {
    if (now - this.lastSweep < this.windowMs) return;
    this.lastSweep = now;
    const cutoff = now - this.windowMs;
    for (const [key, entry] of this.entries) {
      if (entry.timestamps.length === 0 || entry.timestamps[entry.timestamps.length - 1]! <= cutoff) {
        this.entries.delete(key);
      }
    }
  }
}

function defaultIdentify(c: Context<AppEnv>): string {
  const forwarded = c.req.header("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return c.req.header("x-real-ip") ?? "local";
}

export function rateLimit(options: RateLimitOptions): MiddlewareHandler<AppEnv> {
  const limiter = new SlidingWindowRateLimiter(options.limit, options.windowMs);
  const identify = options.identify ?? defaultIdentify;

  return async (c, next) => {
    const identity = identify(c);
    const result = limiter.check(`${options.bucket}:${identity}`);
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
