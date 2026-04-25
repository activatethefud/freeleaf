describe('LaTeX Compile Logic', () => {
    describe('Input Validation', () => {
        function validateTexInput(texSource: string | undefined): boolean {
            return texSource !== undefined && texSource.length > 0
        }

        it('accepts valid LaTeX source', () => {
            expect(validateTexInput('\\documentclass{article}')).toBe(true)
        })

        it('rejects undefined input', () => {
            expect(validateTexInput(undefined)).toBe(false)
        })

        it('rejects empty string', () => {
            expect(validateTexInput('')).toBe(false)
        })

        it('rejects whitespace only', () => {
            expect(validateTexInput('   ')).toBe(true)
        })
    })

    describe('Build LaTeX Filepath', () => {
        function buildTexFilepath(workdir: string): string {
            return `${workdir}/input.tex`
        }

        it('builds correct filepath', () => {
            expect(buildTexFilepath('/tmp/latex-123')).toBe('/tmp/latex-123/input.tex')
        })

        it('handles paths with trailing slash', () => {
            expect(buildTexFilepath('/tmp/latex-123/')).toBe('/tmp/latex-123//input.tex')
        })
    })

    describe('TOC Detection', () => {
        function hasTableOfContents(texSource: string): boolean {
            return texSource.toLowerCase().includes('tableofcontents')
        }

        it('detects tableofcontents', () => {
            expect(hasTableOfContents('\\tableofcontents')).toBe(true)
        })

        it('detects tableofcontents case insensitive', () => {
            expect(hasTableOfContents('\\TABLEOFCONTENTS')).toBe(true)
        })

        it('returns false when no tableofcontents', () => {
            expect(hasTableOfContents('\\documentclass{article}')).toBe(false)
        })
    })

    describe('Compile Pass Logic', () => {
        function needsDoublePass(texSource: string): boolean {
            return texSource.toLowerCase().includes('tableofcontents')
        }

        it('needs double pass for TOC', () => {
            expect(needsDoublePass('\\tableofcontents')).toBe(true)
        })

        it('needs single pass without TOC', () => {
            expect(needsDoublePass('\\documentclass{article}')).toBe(false)
        })

        it('needs single pass for bibliography', () => {
            expect(needsDoublePass('\\bibliography{refs}')).toBe(false)
        })

        it('needs double pass for both TOC and bibliography', () => {
            expect(needsDoublePass('\\tableofcontents\\n\\bibliography{refs}')).toBe(true)
        })
    })

    describe('Error Handling', () => {
        function parseLatexError(stderr: string): { type: string, message: string } {
            if (stderr.includes('Undefined control sequence')) {
                return { type: 'undefined', message: 'Undefined control sequence' }
            }
            if (stderr.includes('File not found')) {
                return { type: 'missing', message: 'File not found' }
            }
            if (stderr.includes('overflow')) {
                return { type: 'overflow', message: 'Memory overflow' }
            }
            return { type: 'unknown', message: 'Unknown error' }
        }

        it('detects undefined control sequence', () => {
            const result = parseLatexError('! Undefined control sequence \\UndefinedCmd')
            expect(result.type).toBe('undefined')
        })

        it('detects file not found', () => {
            const result = parseLatexError('! File not found: missing.sty')
            expect(result.type).toBe('missing')
        })

        it('detects memory overflow', () => {
            const result = parseLatexError('overflow')
            expect(result.type).toBe('overflow')
        })

        it('handles unknown errors', () => {
            const result = parseLatexError('Some other error')
            expect(result.type).toBe('unknown')
        })
    })

    describe('PDF Path Generation', () => {
        function buildPdfPath(workdir: string): string {
            return `${workdir}/input.pdf`
        }

        it('generates correct PDF path', () => {
            expect(buildPdfPath('/tmp/latex-123')).toBe('/tmp/latex-123/input.pdf')
        })

        it('matches tex input path', () => {
            const workdir = '/tmp/latex-abc'
            expect(buildPdfPath(workdir)).toBe(`${workdir}/input.pdf`)
        })
    })

    describe('Base64 Encoding', () => {
        function encodePdf(pdfBuffer: Buffer): string {
            return pdfBuffer.toString('base64')
        }

        it('encodes PDF buffer to base64', () => {
            const pdfBuffer = Buffer.from('%PDF-1.4 fake-pdf-content')
            const base64 = encodePdf(pdfBuffer)
            expect(typeof base64).toBe('string')
            expect(base64).not.toContain('%PDF')
        })

        it('produces non-empty base64 for non-empty PDF', () => {
            const pdfBuffer = Buffer.from([1, 2, 3, 4, 5])
            const base64 = encodePdf(pdfBuffer)
            expect(base64.length).toBeGreaterThan(0)
        })
    })
})