import { createError, readBody, setCookie } from 'h3'
import { getUserStore } from '../utils/users'
import { createSessionToken, getSessionSecret, getSessionTtlMs, isCookieSecure, SESSION_COOKIE } from '../utils/session'
import { enforceRateLimit } from '../utils/security'

export default defineEventHandler(async (event) => {
    enforceRateLimit(event, 'auth')

    // `password` is the SHA-256 digest computed in the browser, so the raw
    // password never leaves the client.
    const { username, password } = await readBody<{ username?: string, password?: string }>(event)

    if (!username || !password) {
        throw createError({ statusCode: 400, statusMessage: 'Missing username or password' })
    }

    const authenticated = getUserStore().verifyUser(username, password)
    if (!authenticated) {
        throw createError({ statusCode: 401, statusMessage: 'Invalid username or password' })
    }

    const ttl = getSessionTtlMs()
    const token = createSessionToken(username, getSessionSecret(), ttl)
    setCookie(event, SESSION_COOKIE, token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: isCookieSecure(),
        path: '/',
        maxAge: Math.floor(ttl / 1000)
    })

    return { authenticated: true, username }
})
