import { describe, it, expect } from 'vitest'
import { UserStore, sha256Hex } from '../server/utils/users'
import { createSessionToken, verifySessionToken } from '../server/utils/session'

/**
 * Auth flow: credentials are verified against the local DB and, on success, an
 * HMAC-signed session token is issued.
 */
describe('Auth Logic', () => {
    function makeStore() {
        const store = new UserStore(':memory:')
        store.ensureUser('nikola', sha256Hex('test-password'))
        return store
    }

    it('accepts valid credentials', () => {
        const store = makeStore()
        expect(store.verifyUser('nikola', sha256Hex('test-password'))).toBe(true)
        store.close()
    })

    it('rejects an invalid password', () => {
        const store = makeStore()
        expect(store.verifyUser('nikola', sha256Hex('wrong'))).toBe(false)
        store.close()
    })

    it('rejects an unknown user', () => {
        const store = makeStore()
        expect(store.verifyUser('ghost', sha256Hex('test-password'))).toBe(false)
        store.close()
    })

    it('issues a session that can be verified', () => {
        const secret = 'test-secret'
        const token = createSessionToken('nikola', secret, 1000, 0)
        expect(verifySessionToken(token, secret, 500)?.username).toBe('nikola')
        expect(verifySessionToken(token, 'wrong', 500)).toBeNull()
    })

    it('does not expose a password hash from the public user listing', () => {
        const store = makeStore()
        expect(JSON.stringify(store.listUsers())).not.toContain('scrypt$')
        store.close()
    })
})
