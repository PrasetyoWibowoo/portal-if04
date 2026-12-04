import { headers } from "next/headers";

interface RateBucket {
    count: number;
    resetAt: number;
}

const globalForRateLimit = globalThis as unknown as {
    if04AuthRateBuckets?: Map<string, RateBucket>;
};

const buckets = globalForRateLimit.if04AuthRateBuckets ?? new Map<string, RateBucket>();
if (!globalForRateLimit.if04AuthRateBuckets) {
    globalForRateLimit.if04AuthRateBuckets = buckets;
}

const MAX_BUCKET_ENTRIES = 1000;

function pruneExpiredBuckets(now: number) {
    if (buckets.size < MAX_BUCKET_ENTRIES) return;
    for (const [key, entry] of buckets.entries()) {
        if (now >= entry.resetAt) {
            buckets.delete(key);
        }
    }
}

export async function getClientRateLimitIp(): Promise<string> {
    try {
        const hdrs = await headers();
        const forwarded = hdrs.get("x-forwarded-for");
        if (forwarded) {
            const first = forwarded.split(",")[0]?.trim();
            if (first) return first;
        }
        const realIp = hdrs.get("x-real-ip")?.trim();
        if (realIp) return realIp;
    } catch {
        // Abaikan jika header tidak tersedia
    }
    return "unknown";
}

export function isRateLimited(
    key: string,
    maxAttempts: number
): { limited: boolean; retryAfterSec: number } {
    const now = Date.now();
    const existing = buckets.get(key);
    if (!existing || now >= existing.resetAt) {
        if (existing) buckets.delete(key);
        return { limited: false, retryAfterSec: 0 };
    }

    if (existing.count >= maxAttempts) {
        return {
            limited: true,
            retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
        };
    }

    return { limited: false, retryAfterSec: 0 };
}

export function recordFailedAttempt(key: string, windowMs: number): void {
    const now = Date.now();
    pruneExpiredBuckets(now);
    const existing = buckets.get(key);
    if (!existing || now >= existing.resetAt) {
        buckets.set(key, { count: 1, resetAt: now + windowMs });
        return;
    }
    existing.count += 1;
}

export function clearRateLimit(key: string): void {
    buckets.delete(key);
}
