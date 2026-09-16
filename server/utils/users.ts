import { DatabaseSync } from 'node:sqlite'
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

/**
 * Small local user store backed by SQLite (Node's built-in `node:sqlite`, so
 * no native dependencies). Passwords are stored as scrypt hashes.
 *
 * NOTE: the client sends SHA-256(password) as a transport digest (so the raw
 * password never travels over the wire); the server then applies scrypt to
 * that digest before storing it. Use `sha256Hex()` to seed users so the digest
 * matches what the login endpoint receives.
 */

const SCRYPT_N = 16384
const SCRYPT_R = 8
const SCRYPT_P = 1
const KEY_LEN = 64

export interface UserRecord {
    id: number
    username: string
    passwordHash: string
    createdAt: string
}

export interface PublicUser {
    id: number
    username: string
    createdAt: string
}

/** SHA-256 hex digest, matching what the browser sends at login. */
export function sha256Hex(input: string): string {
    return createHash('sha256').update(input, 'utf8').digest('hex')
}

/** Derive a storable scrypt hash from the password digest. */
export function hashPassword(passwordDigest: string): string {
    const salt = randomBytes(16)
    const derived = scryptSync(passwordDigest, salt, KEY_LEN, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P })
    return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString('hex')}$${derived.toString('hex')}`
}

/** Constant-time verification of a password digest against a stored hash. */
export function verifyPassword(passwordDigest: string, storedHash: string): boolean {
    try {
        const parts = storedHash.split('$')
        if (parts.length !== 6 || parts[0] !== 'scrypt') {
            return false
        }
        const N = Number.parseInt(parts[1], 10)
        const r = Number.parseInt(parts[2], 10)
        const p = Number.parseInt(parts[3], 10)
        const salt = Buffer.from(parts[4], 'hex')
        const expected = Buffer.from(parts[5], 'hex')
        if (!Number.isFinite(N) || !Number.isFinite(r) || !Number.isFinite(p)) return false
        if (salt.length === 0 || expected.length === 0) return false

        const derived = scryptSync(passwordDigest, salt, expected.length, { N, r, p })
        return derived.length === expected.length && timingSafeEqual(derived, expected)
    } catch {
        return false
    }
}

// Hash used to spend comparable time when a username does not exist,
// reducing user-enumeration timing signals.
const DUMMY_HASH = hashPassword(randomBytes(16).toString('hex'))

export class UserStore {
    private db: DatabaseSync
    private closed = false

    constructor(path: string) {
        if (path !== ':memory:') {
            mkdirSync(dirname(resolve(path)), { recursive: true })
        }
        this.db = new DatabaseSync(path)
        this.db.exec(`
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT (datetime('now'))
            );
        `)
    }

    count(): number {
        const row = this.db.prepare('SELECT COUNT(*) AS n FROM users').get() as { n: number | bigint }
        return Number(row.n)
    }

    findUser(username: string): UserRecord | null {
        const row = this.db
            .prepare('SELECT id, username, password_hash AS passwordHash, created_at AS createdAt FROM users WHERE username = ?')
            .get(username) as UserRecord | undefined
        return row ?? null
    }

    listUsers(): PublicUser[] {
        return this.db
            .prepare('SELECT id, username, created_at AS createdAt FROM users ORDER BY username')
            .all() as unknown as PublicUser[]
    }

    createUser(username: string, passwordDigest: string): PublicUser {
        const hash = hashPassword(passwordDigest)
        this.db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)').run(username, hash)
        const user = this.findUser(username)
        if (!user) {
            throw new Error('Failed to create user')
        }
        return { id: user.id, username: user.username, createdAt: user.createdAt }
    }

    /** Insert the user if missing. With `update`, also refresh the password. */
    ensureUser(username: string, passwordDigest: string, opts: { update?: boolean } = {}): { created: boolean } {
        const existing = this.findUser(username)
        if (existing) {
            if (opts.update) {
                this.db.prepare('UPDATE users SET password_hash = ? WHERE username = ?').run(hashPassword(passwordDigest), username)
            }
            return { created: false }
        }
        this.createUser(username, passwordDigest)
        return { created: true }
    }

    verifyUser(username: string, passwordDigest: string): boolean {
        const user = this.findUser(username)
        if (!user) {
            verifyPassword(passwordDigest, DUMMY_HASH)
            return false
        }
        return verifyPassword(passwordDigest, user.passwordHash)
    }

    close(): void {
        if (!this.closed) {
            this.db.close()
            this.closed = true
        }
    }
}

export function getUsersDbPath(env: NodeJS.ProcessEnv = process.env): string {
    return env.USERS_DB_PATH || 'data/users.db'
}

let defaultStore: UserStore | null = null

export function getUserStore(): UserStore {
    if (!defaultStore) {
        defaultStore = new UserStore(getUsersDbPath())
    }
    return defaultStore
}

/** Test helper: drop the process-wide store (optionally close it). */
export function resetUserStore(close = false): void {
    if (defaultStore && close) {
        defaultStore.close()
    }
    defaultStore = null
}
