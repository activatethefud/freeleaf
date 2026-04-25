describe('Auth Logic', () => {
  const users = [
    {
      username: 'nikola',
      password: 'REMOVED_SECRET_HASH'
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
})