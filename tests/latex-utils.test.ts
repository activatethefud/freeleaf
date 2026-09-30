import { describe, it, expect } from 'vitest'
import {
    extractMissingFile,
    parseLatexLog,
    buildExcerpt
} from '../server/utils/latex'

// The exact log produced when a model generated a ctexart document while the
// compile image only had texlive-xetex installed.
const CTEX_ERROR_LOG = `This is XeTeX, Version 3.141592653-2.6-0.999994 (TeX Live 2022/Debian) (preloaded format=xelatex)
 restricted \\write18 enabled.
entering extended mode
(./input.tex
LaTeX2e <2022-11-01> patch level 1
L3 programming layer <2023-01-16>
! LaTeX Error: File \`ctexart.cls' not found.

Type X to quit or <RETURN> to proceed,
or enter new name. (Default extension: cls)
Enter file name:
! Emergency stop.
<read *>
l.2 \\usepackage {amsmath,amssymb}^^M
No pages of output.
Transcript written on input.log.
STDERR:`

describe('LaTeX log parsing', () => {
    describe('extractMissingFile', () => {
        it('extracts ctexart.cls from a "File ... not found" error', () => {
            expect(extractMissingFile(CTEX_ERROR_LOG)).toBe('ctexart.cls')
        })

        it('extracts .sty files', () => {
            const log = '! LaTeX Error: File `algorithm2e.sty\' not found.'
            expect(extractMissingFile(log)).toBe('algorithm2e.sty')
        })

        it("handles the \"I can't find file\" variant", () => {
            const log = "! I can't find file `myclass.cls'."
            expect(extractMissingFile(log)).toBe('myclass.cls')
        })

        it('handles "not found on input line"', () => {
            const log = "! LaTeX Error: File `siunitx.sty' not found on input line 4."
            expect(extractMissingFile(log)).toBe('siunitx.sty')
        })

        it('returns undefined when nothing is missing', () => {
            expect(extractMissingFile('Overfull \\hbox at line 10')).toBeUndefined()
        })
    })

    describe('parseLatexLog - missing file', () => {
        it('classifies the ctexart failure', () => {
            const info = parseLatexLog(CTEX_ERROR_LOG)
            expect(info.kind).toBe('missing-file')
            expect(info.missingFile).toBe('ctexart.cls')
            expect(info.message).toContain('ctexart.cls')
        })

        it('suggests the Debian package that provides ctexart', () => {
            const info = parseLatexLog(CTEX_ERROR_LOG)
            expect(info.hint).toContain('texlive-lang-chinese')
        })

        it('suggests texlive-pictures for tikz', () => {
            const info = parseLatexLog("! LaTeX Error: File `tikz.sty' not found.")
            expect(info.kind).toBe('missing-file')
            expect(info.hint).toContain('texlive-pictures')
        })

        it('gives a generic hint for unknown packages', () => {
            const info = parseLatexLog("! LaTeX Error: File `totally-unknown.sty' not found.")
            expect(info.kind).toBe('missing-file')
            expect(info.hint).toContain('texlive-')
        })
    })

    describe('parseLatexLog - other errors', () => {
        it('detects undefined control sequences', () => {
            const info = parseLatexLog('! Undefined control sequence.\n\\fooBarBaz')
            expect(info.kind).toBe('undefined-control-sequence')
            expect(info.message).toContain('fooBarBaz')
        })

        it('detects emergency stops', () => {
            const info = parseLatexLog('some output\n! Emergency stop.\n<read *>')
            expect(info.kind).toBe('emergency-stop')
        })

        it('detects font problems', () => {
            const info = parseLatexLog('! Font \\CJKfont not loadable: metric data not found')
            expect(info.kind).toBe('font')
            expect(info.hint).toContain('fonts-')
        })

        it('detects overfull boxes', () => {
            const info = parseLatexLog('Overfull \\hbox (12.0pt too wide) in paragraph')
            expect(info.kind).toBe('overfull')
        })

        it('prefers a fatal error over an overfull warning', () => {
            const info = parseLatexLog('! Something weird happened\nOverfull \\hbox (12.0pt too wide)')
            expect(info.kind).toBe('unknown')
            expect(info.message).toContain('Something weird')
        })

        it('prefers a missing file over a later emergency stop', () => {
            const info = parseLatexLog(CTEX_ERROR_LOG)
            expect(info.kind).toBe('missing-file')
        })

        it('falls back to unknown for other failures', () => {
            const info = parseLatexLog('! Something weird happened')
            expect(info.kind).toBe('unknown')
            expect(info.message.length).toBeGreaterThan(0)
        })
    })

    describe('buildExcerpt', () => {
        it('bounds the excerpt length', () => {
            const huge = 'x'.repeat(50_000) + '! LaTeX Error: boom'
            expect(buildExcerpt(huge).length).toBeLessThanOrEqual(800)
        })

        it('centers the excerpt around the first error marker', () => {
            const log = 'noise\n'.repeat(50) + '! LaTeX Error: File `x.sty\' not found.'
            expect(buildExcerpt(log)).toContain('not found')
        })
    })
})
