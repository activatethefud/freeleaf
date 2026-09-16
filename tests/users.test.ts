import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { UserStore, hashPassword, verifyPassword, sha256Hex } from '../server/utils/users'

describe('Password hashing (scrypt)', () => {
    it('verifies a correct digest', () => {
        const digest = sha256Hex('test-password')
        const stored = hashPassword(digest)
        expect(stored.startsWith('scrypt$')).toBe(true)
        expect(verifyPassword(digest, stored)).toBe(true)
    })

    it('rejects an incorrect digest', () => {
        const stored = hashPassword(sha256Hex('test-password'))
        expect(verifyPassword(sha256Hex('other'), stored)).toBe(false)
    })

    it('never stores the plaintext and uses a fresh salt each time', () => {
        const digest = sha256Hex('test-password')
        const a = hashPassword(digest)
        const b = hashPassword(digest)
        expect(a).not.toBe(b)
        expect(a).not.toContain('test-password')
        expect(a).not.toContain(digest)
    })

    it('rejects malformed hashes', () => {
        expect(verifyPassword('x', 'not-a-hash')).toBe(false)
        expect(verifyPassword('x', 'scrypt$1$2$3')).toBe(false)
        expect(verifyPassword('x', '')).toBe(false)
    })

    it('sha256Hex matches a known digest and the browser format', () => {
        expect(sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
    })
})

describe('UserStore (SQLite)', () => {
    let dir: string
    let store: UserStore

    beforeEach(() => {
        dir = mkdtempSync(join(tmpdir(), 'freeleaf-users-'))
        store = new UserStore(join(dir, 'users.db'))
    })

    afterEach(() => {
        store.close()
        rmSync(dir, { recursive: true, force: true })
    })

    it('starts empty', () => {
        expect(store.count()).toBe(0)
        expect(store.listUsers()).toEqual([])
    })

    it('creates and finds a user', () => {
        const created = store.createUser('nikola', sha256Hex('test-password'))
        expect(created.username).toBe('nikola')
        expect(store.findUser('nikola')?.username).toBe('nikola')
        expect(store.count()).toBe(1)
    })

    it('does not leak the password hash through listUsers', () => {
        store.createUser('nikola', sha256Hex('test-password'))
        const [user] = store.listUsers()
        expect(Object.keys(user)).not.toContain('passwordHash')
    })

    it('verifies correct and rejects wrong credentials', () => {
        store.createUser('nikola', sha256Hex('test-password'))
        expect(store.verifyUser('nikola', sha256Hex('test-password'))).toBe(true)
        expect(store.verifyUser('nikola', sha256Hex('wrong'))).toBe(false)
        expect(store.verifyUser('ghost', sha256Hex('test-password'))).toBe(false)
    })

    it('enforces unique usernames', () => {
        store.createUser('nikola', sha256Hex('a'))
        expect(() => store.createUser('nikola', sha256Hex('b'))).toThrow()
    })

    it('ensureUser is idempotent; update refreshes the password', () => {
        expect(store.ensureUser('nikola', sha256Hex('one')).created).toBe(true)
        expect(store.ensureUser('nikola', sha256Hex('two')).created).toBe(false)
        expect(store.verifyUser('nikola', sha256Hex('one'))).toBe(true)

        store.ensureUser('nikola', sha256Hex('two'), { update: true })
        expect(store.verifyUser('nikola', sha256Hex('two'))).toBe(true)
    })

    it('persists users across re-open', () => {
        const path = join(dir, 'users.db')
        store.createUser('nikola', sha256Hex('test-password'))
        store.close()

        const reopened = new UserStore(path)
        expect(reopened.verifyUser('nikola', sha256Hex('test-password'))).toBe(true)
        reopened.close()
    })
})
