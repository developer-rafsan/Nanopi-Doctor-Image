import { NextRequest } from "next/server";
import crypto from "node:crypto";

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const store = new Map<string, RateLimitEntry>();
const MAX_ENTRIES = 10_000;
const GC_INTERVAL_MS = 60 * 1000;

let lastGC = Date.now();

function gc() {
  const now = Date.now();
  if (now - lastGC < GC_INTERVAL_MS) return;
  lastGC = now;
  for (const [key, entry] of store) {
    if (entry.resetAt < now) store.delete(key);
  }
}

export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip") ?? "unknown";
}

export function rateLimit(
  request: NextRequest,
  limit = Number(process.env.RATE_LIMIT_PER_MINUTE ?? 1000),
  windowMs = 60 * 1000
): { ok: true } | { ok: false; retryAfter: number } {
  gc();
  const ip = getClientIp(request);
  const key = `rl:${ip}`;

  const now = Date.now();
  const entry = store.get(key);

  if (entry && entry.resetAt > now) {
    entry.count += 1;
    if (entry.count > limit) {
      return { ok: false, retryAfter: Math.ceil((entry.resetAt - now) / 1000) };
    }
    store.set(key, entry);
    return { ok: true };
  }

  if (store.size > MAX_ENTRIES) {
    store.clear();
  }

  store.set(key, { count: 1, resetAt: now + windowMs });
  return { ok: true };
}

export function generateTempId(): string {
  return crypto.randomBytes(16).toString("hex");
}
