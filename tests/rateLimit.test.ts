import { describe, it, expect } from 'vitest'
import { RateLimiter } from '../server/utils/rateLimit'

describe('RateLimiter', () => {
    it('allows up to the limit then blocks', () => {
        const rl = new RateLimiter(3, 1000)
        expect(rl.check('k', 0).allowed).toBe(true)
        expect(rl.check('k', 1).allowed).toBe(true)
        const third = rl.check('k', 2)
        expect(third.allowed).toBe(true)
        expect(third.remaining).toBe(0)
        const fourth = rl.check('k', 3)
        expect(fourth.allowed).toBe(false)
        expect(fourth.retryAfterMs).toBeGreaterThan(0)
    })

    it('isolates keys from each other', () => {
        const rl = new RateLimiter(1, 1000)
        expect(rl.check('a', 0).allowed).toBe(true)
        expect(rl.check('b', 0).allowed).toBe(true)
        expect(rl.check('a', 1).allowed).toBe(false)
        expect(rl.check('b', 1).allowed).toBe(false)
    })

    it('frees capacity once the window passes', () => {
        const rl = new RateLimiter(1, 1000)
        expect(rl.check('k', 0).allowed).toBe(true)
        expect(rl.check('k', 500).allowed).toBe(false)
        expect(rl.check('k', 1001).allowed).toBe(true)
    })

    it('prunes inactive buckets to bound memory', () => {
        const rl = new RateLimiter(2, 1000)
        rl.check('old', 0)
        rl.check('new', 2000)
        rl.prune(2000)
        expect(rl.size()).toBe(1)
    })

    it('rejects invalid configuration', () => {
        expect(() => new RateLimiter(0, 1000)).toThrow()
        expect(() => new RateLimiter(1, 0)).toThrow()
    })
})
