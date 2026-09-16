import { describe, it, expect } from 'vitest'
import { isPublicApiPath } from '../server/utils/auth'
import { buildXelatexArgs, getXelatexTimeoutMs, getMaxTexBytes } from '../server/utils/compile'

describe('API auth guard', () => {
    it('leaves login/logout/session public', () => {
        expect(isPublicApiPath('/api/auth')).toBe(true)
        expect(isPublicApiPath('/api/session')).toBe(true)
        expect(isPublicApiPath('/api/logout')).toBe(true)
    })

    it('tolerates query strings and trailing slashes', () => {
        expect(isPublicApiPath('/api/auth?foo=bar')).toBe(true)
        expect(isPublicApiPath('/api/auth/')).toBe(true)
        expect(isPublicApiPath('/api/session/')).toBe(true)
    })

    it('protects the sensitive, expensive endpoints', () => {
        expect(isPublicApiPath('/api/llmgenerate')).toBe(false)
        expect(isPublicApiPath('/api/compiletex')).toBe(false)
        expect(isPublicApiPath('/api/users')).toBe(false)
        expect(isPublicApiPath('/api/anything-else')).toBe(false)
    })
})

describe('xelatex invocation hardening', () => {
    it('disables shell escape', () => {
        expect(buildXelatexArgs()).toContain('-no-shell-escape')
    })

    it('halts on first error and runs non-interactively', () => {
        const args = buildXelatexArgs()
        expect(args).toContain('-interaction=nonstopmode')
        expect(args).toContain('-halt-on-error')
        expect(args[args.length - 1]).toBe('input.tex')
    })

    it('reads limits from env with safe defaults', () => {
        expect(getXelatexTimeoutMs({ XELATEX_TIMEOUT_MS: '5000' })).toBe(5000)
        expect(getXelatexTimeoutMs({})).toBe(20000)
        expect(getXelatexTimeoutMs({ XELATEX_TIMEOUT_MS: '-1' })).toBe(20000)
        expect(getMaxTexBytes({ MAX_TEX_BYTES: '123' })).toBe(123)
        expect(getMaxTexBytes({})).toBe(200000)
    })
})
