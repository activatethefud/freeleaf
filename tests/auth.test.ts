describe('Auth Logic', () => {
    const users = [
        {
            username: "nikola",
            password: "REMOVED_SECRET_HASH"
        }
    ]

    function validateAuth(username: string, password: string): boolean {
        for (const user of users) {
            if (user.username === username && user.password === password) {
                return true
            }
        }
        return false
    }

    it('returns true for valid credentials', () => {
        expect(validateAuth('nikola', 'REMOVED_SECRET_HASH')).toBe(true)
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