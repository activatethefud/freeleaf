import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

/**
 * Stateless, HMAC-signed session tokens stored in an HttpOnly cookie.
 * Dependency-free so it can be unit-tested directly.
 */

export const SESSION_COOKIE = 'freeleaf_session'

const DEFAULT_TTL_MS = 7 * 24 * 60 * 60 * 1000 // 7 days

export interface SessionPayload {
    username: string
    exp: number
}

function sign(data: string, secret: string): string {
    return createHmac('sha256', secret).update(data).digest('base64url')
}

export function createSessionToken(username: string, secret: string, ttlMs: number = DEFAULT_TTL_MS, now: number = Date.now()): string {
    const payload: SessionPayload = { username, exp: now + ttlMs }
    const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
    return `${body}.${sign(body, secret)}`
}

export function verifySessionToken(token: string | undefined | null, secret: string, now: number = Date.now()): SessionPayload | null {
    if (!token || !secret) {
        return null
    }
    const idx = token.lastIndexOf('.')
    if (idx <= 0 || idx === token.length - 1) {
        return null
    }
    const body = token.slice(0, idx)
    const signature = token.slice(idx + 1)
    const expected = sign(body, secret)

    const a = Buffer.from(signature)
    const b = Buffer.from(expected)
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
        return null
    }

    let payload: SessionPayload
    try {
        payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'))
    } catch {
        return null
    }
    if (!payload || typeof payload.username !== 'string' || typeof payload.exp !== 'number') {
        return null
    }
    if (payload.exp < now) {
        return null
    }
    return payload
}

export function getSessionTtlMs(env: NodeJS.ProcessEnv = process.env): number {
    const raw = env.SESSION_TTL_MS
    const n = raw ? Number.parseInt(raw, 10) : NaN
    return Number.isFinite(n) && n > 0 ? n : DEFAULT_TTL_MS
}

export function isCookieSecure(env: NodeJS.ProcessEnv = process.env): boolean {
    return env.COOKIE_SECURE === 'true'
}

let ephemeralSecret: string | null = null

/**
 * Session signing secret. Uses `SESSION_SECRET` when set; otherwise generates
 * an ephemeral one (sessions are invalidated on restart).
 */
export function getSessionSecret(env: NodeJS.ProcessEnv = process.env): string {
    if (env.SESSION_SECRET) {
        return env.SESSION_SECRET
    }
    if (!ephemeralSecret) {
        ephemeralSecret = randomBytes(32).toString('hex')
        console.warn('[freeleaf] SESSION_SECRET is not set - using an ephemeral secret; sessions will not survive a restart.')
    }
    return ephemeralSecret
}
