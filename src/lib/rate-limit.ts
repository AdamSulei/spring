/**
 * Simple in-memory rate limiter for Next.js API routes.
 * Note: This works per-process. In a multi-instance deployment,
 * consider using Redis or similar for shared state.
 */

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const store = new Map<string, RateLimitEntry>();

// Clean up expired entries every 5 minutes
if (typeof setInterval !== "undefined") {
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of store.entries()) {
      if (now >= entry.resetAt) {
        store.delete(key);
      }
    }
  }, 5 * 60 * 1000);
}

interface RateLimitOptions {
  /** Maximum number of requests allowed in the window */
  maxRequests: number;
  /** Time window in seconds */
  windowSeconds: number;
}

interface RateLimitResult {
  success: boolean;
  remaining: number;
  resetAt: number;
}

/**
 * Check rate limit for a given key (usually IP + endpoint).
 */
export function checkRateLimit(
  key: string,
  options: RateLimitOptions
): RateLimitResult {
  const now = Date.now();
  const entry = store.get(key);

  if (!entry || now >= entry.resetAt) {
    // First request or window expired
    store.set(key, {
      count: 1,
      resetAt: now + options.windowSeconds * 1000,
    });
    return {
      success: true,
      remaining: options.maxRequests - 1,
      resetAt: now + options.windowSeconds * 1000,
    };
  }

  if (entry.count >= options.maxRequests) {
    return {
      success: false,
      remaining: 0,
      resetAt: entry.resetAt,
    };
  }

  entry.count++;
  return {
    success: true,
    remaining: options.maxRequests - entry.count,
    resetAt: entry.resetAt,
  };
}

/**
 * Get the client IP from a request.
 * Handles common proxy headers.
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  const realIp = request.headers.get("x-real-ip");
  if (realIp) {
    return realIp;
  }
  return "unknown";
}

// Preset configurations
export const RATE_LIMITS = {
  /** Auth endpoints: 10 attempts per 15 minutes */
  auth: { maxRequests: 10, windowSeconds: 15 * 60 },
  /** General API: 60 requests per minute */
  api: { maxRequests: 60, windowSeconds: 60 },
  /** Search: 20 requests per minute */
  search: { maxRequests: 20, windowSeconds: 60 },
} as const;
