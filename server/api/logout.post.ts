import { deleteCookie } from 'h3'
import { SESSION_COOKIE } from '../utils/session'

export default defineEventHandler((event) => {
    deleteCookie(event, SESSION_COOKIE, { path: '/' })
    return { authenticated: false }
})
