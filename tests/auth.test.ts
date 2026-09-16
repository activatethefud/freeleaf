describe('Auth Logic', () => {
    // Dummy hash for tests only (SHA256 of the empty string). Never use a real
    // credential hash in committed files.
    const DEMO_HASH = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'

    function validateAuth(username: string, password: string): boolean {
        const users = [
            { username: "nikola", password: DEMO_HASH }
        ]
        for (const user of users) {
            if (user.username === username && user.password === password) {
                return true
            }
        }
        return false
    }

    function parseUsersFromEnv(usersEnv: string): Array<{username: string, password: string}> {
        const users: Array<{username: string, password: string}> = []
        if (!usersEnv) return []

        const userLines = usersEnv.split(',')
        for (const line of userLines) {
            const [username, password] = line.split(':')
            if (username && password) {
                users.push({ username: username.trim(), password: password.trim() })
            }
        }
        return users
    }

    it('returns true for valid credentials', () => {
        expect(validateAuth('nikola', DEMO_HASH)).toBe(true)
    })

    it('returns false for invalid username', () => {
        expect(validateAuth('wrong', 'password')).toBe(false)
    })

    it('returns false for invalid password', () => {
        expect(validateAuth('nikola', 'wrong')).toBe(false)
    })

    it('returns false for missing credentials', () => {
        expect(validateAuth('', '')).toBe(false)
    })

    it('returns false for null username', () => {
        expect(validateAuth(null as any, 'password')).toBe(false)
    })

    it('returns false for null password', () => {
        expect(validateAuth('nikola', null as any)).toBe(false)
    })

    it('returns false for undefined credentials', () => {
        expect(validateAuth(undefined as any, undefined as any)).toBe(false)
    })

    it('is case sensitive for username', () => {
        expect(validateAuth('Nikola', 'password')).toBe(false)
    })

    it('handles multiple user credentials', () => {
        const multiUser = [
            { username: 'admin', password: 'hash1' },
            { username: 'user1', password: 'hash2' }
        ]
        const validateMulti = (username: string, password: string) =>
            multiUser.some(u => u.username === username && u.password === password)

        expect(validateMulti('admin', 'hash1')).toBe(true)
        expect(validateMulti('user1', 'hash2')).toBe(true)
        expect(validateMulti('admin', 'wrong')).toBe(false)
    })
})

describe('User Parsing from Env', () => {
    function parseUsersFromEnv(usersEnv: string): Array<{username: string, password: string}> {
        const users: Array<{username: string, password: string}> = []
        if (!usersEnv) return []

        const userLines = usersEnv.split(',')
        for (const line of userLines) {
            const [username, password] = line.split(':')
            if (username && password) {
                users.push({ username: username.trim(), password: password.trim() })
            }
        }
        return users
    }

    it('parses empty env to empty array', () => {
        expect(parseUsersFromEnv('')).toEqual([])
    })

    it('parses single user', () => {
        const users = parseUsersFromEnv('nikola:hash123')
        expect(users).toEqual([{ username: 'nikola', password: 'hash123' }])
    })

    it('parses multiple users', () => {
        const users = parseUsersFromEnv('nikola:hash1,admin:hash2,user:hash3')
        expect(users.length).toBe(3)
        expect(users[0]).toEqual({ username: 'nikola', password: 'hash1' })
        expect(users[1]).toEqual({ username: 'admin', password: 'hash2' })
        expect(users[2]).toEqual({ username: 'user', password: 'hash3' })
    })

    it('trims whitespace from credentials', () => {
        const users = parseUsersFromEnv(' nikola : hash123 ')
        expect(users).toEqual([{ username: 'nikola', password: 'hash123' }])
    })

    it('skips invalid entries (no colon)', () => {
        const users = parseUsersFromEnv('nikola:hash1,invalid-entry,admin:hash2')
        expect(users.length).toBe(2)
        expect(users[0].username).toBe('nikola')
        expect(users[1].username).toBe('admin')
    })
})