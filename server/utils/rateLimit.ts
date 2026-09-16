/**
 * Tiny in-memory sliding-window rate limiter.
 * Dependency-free so it can be unit-tested with an injected clock.
 */

export interface RateLimitResult {
    allowed: boolean
    remaining: number
    retryAfterMs: number
}

interface Bucket {
    hits: number[]
}

export class RateLimiter {
    private buckets = new Map<string, Bucket>()

    constructor(private readonly limit: number, private readonly windowMs: number) {
        if (limit <= 0) throw new Error('limit must be > 0')
        if (windowMs <= 0) throw new Error('windowMs must be > 0')
    }

    check(key: string, now: number = Date.now()): RateLimitResult {
        const cutoff = now - this.windowMs
        const bucket = this.buckets.get(key) ?? { hits: [] }
        const hits = bucket.hits.filter(t => t > cutoff)

        if (hits.length >= this.limit) {
            bucket.hits = hits
            this.buckets.set(key, bucket)
            const retryAfterMs = Math.max(0, hits[0] + this.windowMs - now)
            return { allowed: false, remaining: 0, retryAfterMs }
        }

        hits.push(now)
        bucket.hits = hits
        this.buckets.set(key, bucket)
        return { allowed: true, remaining: this.limit - hits.length, retryAfterMs: 0 }
    }

    /** Drop buckets with no recent activity to bound memory usage. */
    prune(now: number = Date.now()): void {
        const cutoff = now - this.windowMs
        for (const [key, bucket] of this.buckets) {
            const hits = bucket.hits.filter(t => t > cutoff)
            if (hits.length === 0) {
                this.buckets.delete(key)
            } else {
                bucket.hits = hits
            }
        }
    }

    size(): number {
        return this.buckets.size
    }

    reset(): void {
        this.buckets.clear()
    }
}
