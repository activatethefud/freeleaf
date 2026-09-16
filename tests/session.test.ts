import { describe, it, expect } from 'vitest'
import {
    createSessionToken,
    verifySessionToken,
    getSessionTtlMs,
    isCookieSecure,
    SESSION_COOKIE
} from '../server/utils/session'

const SECRET = 'test-secret-please-change'
const T0 = 1_700_000_000_000

describe('session tokens', () => {
    it('round-trips a valid token', () => {
        const token = createSessionToken('nikola', SECRET, 1000, T0)
        const payload = verifySessionToken(token, SECRET, T0 + 500)
        expect(payload?.username).toBe('nikola')
        expect(payload?.exp).toBe(T0 + 1000)
    })

    it('rejects a token signed with a different secret', () => {
        const token = createSessionToken('nikola', SECRET, 1000, T0)
        expect(verifySessionToken(token, 'other-secret', T0)).toBeNull()
    })

    it('rejects a tampered payload (privilege escalation attempt)', () => {
        const token = createSessionToken('nikola', SECRET, 1000, T0)
        const [, signature] = token.split('.')
        const forged = Buffer.from(JSON.stringify({ username: 'admin', exp: T0 + 99999 })).toString('base64url')
        expect(verifySessionToken(`${forged}.${signature}`, SECRET, T0)).toBeNull()
    })

    it('rejects expired tokens', () => {
        const token = createSessionToken('nikola', SECRET, 1000, T0)
        expect(verifySessionToken(token, SECRET, T0 + 999)).not.toBeNull()
        expect(verifySessionToken(token, SECRET, T0 + 1001)).toBeNull()
    })

    it('rejects malformed tokens', () => {
        expect(verifySessionToken('', SECRET, T0)).toBeNull()
        expect(verifySessionToken(undefined, SECRET, T0)).toBeNull()
        expect(verifySessionToken(null, SECRET, T0)).toBeNull()
        expect(verifySessionToken('garbage', SECRET, T0)).toBeNull()
        expect(verifySessionToken('a.b', SECRET, T0)).toBeNull()
    })

    it('exposes the cookie name', () => {
        expect(SESSION_COOKIE).toBe('freeleaf_session')
    })

    it('reads TTL and cookie flags from the environment', () => {
        expect(getSessionTtlMs({ SESSION_TTL_MS: '5000' })).toBe(5000)
        expect(getSessionTtlMs({})).toBeGreaterThan(0)
        expect(isCookieSecure({ COOKIE_SECURE: 'true' })).toBe(true)
        expect(isCookieSecure({ COOKIE_SECURE: 'false' })).toBe(false)
        expect(isCookieSecure({})).toBe(false)
    })
})
