import type { H3Event } from 'h3'
import { createError, getCookie } from 'h3'
import { SESSION_COOKIE, verifySessionToken, getSessionSecret, type SessionPayload } from './session'

/** Server-side auth helpers shared by the middleware and API routes. */

const PUBLIC_API_PATHS = new Set(['/api/auth', '/api/session', '/api/logout'])

/** Paths that must remain reachable without a session (login/logout/probe). */
export function isPublicApiPath(path: string): boolean {
    const clean = (path || '').split('?')[0].replace(/\/+$/, '') || '/'
    return PUBLIC_API_PATHS.has(clean)
}

export function getAuthUser(event: H3Event): SessionPayload | null {
    const token = getCookie(event, SESSION_COOKIE)
    return verifySessionToken(token, getSessionSecret())
}

export function requireAuth(event: H3Event): SessionPayload {
    const user = getAuthUser(event)
    if (!user) {
        throw createError({ statusCode: 401, statusMessage: 'Authentication required' })
    }
    return user
}
