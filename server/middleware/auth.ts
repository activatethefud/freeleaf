import { isPublicApiPath, requireAuth } from '../utils/auth'

/**
 * Fail-closed auth guard for every API route except the public ones
 * (login, logout, session probe). Runs before route handlers.
 */
export default defineEventHandler((event) => {
    const path = event.path || ''
    if (!path.startsWith('/api/')) {
        return
    }
    if (isPublicApiPath(path)) {
        return
    }
    event.context.user = requireAuth(event)
})
