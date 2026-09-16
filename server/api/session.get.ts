import { getAuthUser } from '../utils/auth'

/** Public probe the client uses on load to decide whether to show the login form. */
export default defineEventHandler((event) => {
    const user = getAuthUser(event)
    return { authenticated: !!user, username: user?.username ?? null }
})
