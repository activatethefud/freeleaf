import type { H3Event } from 'h3'
import { createError, getRequestIP, setResponseHeader } from 'h3'
import { RateLimiter } from './rateLimit'

/** Request guards: rate limiting wired to H3 events. */

export type RateLimitBucket = 'llm' | 'compile' | 'auth'

function positiveInt(value: string | undefined, fallback: number): number {
    const n = value ? Number.parseInt(value, 10) : NaN
    return Number.isFinite(n) && n > 0 ? n : fallback
}

const limiters: Partial<Record<RateLimitBucket, RateLimiter>> = {}

function buildLimiter(bucket: RateLimitBucket, env: NodeJS.ProcessEnv = process.env): RateLimiter {
    if (bucket === 'auth') {
        return new RateLimiter(
            positiveInt(env.LOGIN_RATE_LIMIT_MAX, 10),
            positiveInt(env.LOGIN_RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000)
        )
    }
    return new RateLimiter(
        positiveInt(env.RATE_LIMIT_MAX, 30),
        positiveInt(env.RATE_LIMIT_WINDOW_MS, 60 * 1000)
    )
}

function getLimiter(bucket: RateLimitBucket): RateLimiter {
    if (!limiters[bucket]) {
        limiters[bucket] = buildLimiter(bucket)
    }
    return limiters[bucket]!
}

export function getClientIp(event: H3Event): string {
    return getRequestIP(event, { xForwardedFor: true })
        || event.node?.req?.socket?.remoteAddress
        || 'unknown'
}

export function enforceRateLimit(event: H3Event, bucket: RateLimitBucket): void {
    const limiter = getLimiter(bucket)
    limiter.prune()
    const result = limiter.check(`${bucket}:${getClientIp(event)}`)
    setResponseHeader(event, 'X-RateLimit-Remaining', String(result.remaining))
    if (!result.allowed) {
        setResponseHeader(event, 'Retry-After', String(Math.ceil(result.retryAfterMs / 1000)))
        throw createError({ statusCode: 429, statusMessage: 'Too many requests. Please slow down and try again shortly.' })
    }
}

/** Test helper: drop cached limiters so env changes take effect. */
export function resetRateLimiters(): void {
    for (const key of Object.keys(limiters) as RateLimitBucket[]) {
        delete limiters[key]
    }
}
