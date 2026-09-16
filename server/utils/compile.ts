/** xelatex invocation hardening + limits. Kept pure for unit tests. */

/** Shell escape is explicitly disabled; halt on first error; no interaction. */
export function buildXelatexArgs(): string[] {
    return ['-no-shell-escape', '-interaction=nonstopmode', '-halt-on-error', 'input.tex']
}

export function getXelatexTimeoutMs(env: NodeJS.ProcessEnv = process.env): number {
    const n = env.XELATEX_TIMEOUT_MS ? Number.parseInt(env.XELATEX_TIMEOUT_MS, 10) : NaN
    return Number.isFinite(n) && n > 0 ? n : 20000
}

export function getMaxTexBytes(env: NodeJS.ProcessEnv = process.env): number {
    const n = env.MAX_TEX_BYTES ? Number.parseInt(env.MAX_TEX_BYTES, 10) : NaN
    return Number.isFinite(n) && n > 0 ? n : 200000
}
