/**
 * Helpers for interpreting xelatex output.
 *
 * Kept free of Nuxt/Nitro imports so it can be unit-tested directly.
 */

export type LatexErrorKind =
    | 'missing-file'
    | 'undefined-control-sequence'
    | 'emergency-stop'
    | 'font'
    | 'overfull'
    | 'unknown';

export interface LatexErrorInfo {
    kind: LatexErrorKind;
    message: string;
    excerpt: string;
    missingFile?: string;
    hint?: string;
}

/**
 * Maps a missing file to the Debian/Ubuntu TeX Live package that provides it.
 * Used to give an actionable hint instead of a raw log dump.
 */
const APT_PACKAGE_HINTS: Record<string, string> = {
    'ctexart.cls': 'texlive-lang-chinese',
    'ctexbook.cls': 'texlive-lang-chinese',
    'ctexrep.cls': 'texlive-lang-chinese',
    'ctex.sty': 'texlive-lang-chinese',
    'ctexhook.sty': 'texlive-lang-chinese',
    'ctexpatch.sty': 'texlive-lang-chinese',
    'xeCJK.sty': 'texlive-lang-chinese',
    'xeCJKfntef.sty': 'texlive-lang-chinese',
    'CJK.sty': 'texlive-lang-chinese',
    'tikz.sty': 'texlive-pictures',
    'pgfplots.sty': 'texlive-pictures',
    'pgf.sty': 'texlive-pictures',
    'biblatex.sty': 'texlive-bibtex-extra',
    'mhchem.sty': 'texlive-science',
    'siunitx.sty': 'texlive-science',
    'algorithm2e.sty': 'texlive-science',
    'algorithmic.sty': 'texlive-science',
    'IEEEtran.cls': 'texlive-publishers',
    'elsarticle.cls': 'texlive-publishers',
    'revtex4-2.cls': 'texlive-publishers'
};

const MISSING_FILE_PATTERNS = [
    // ! LaTeX Error: File `ctexart.cls' not found.
    /File [`'"]([^`'"]+\.(?:cls|sty|def|cfg|fd|clo|ldf|ttf|otf|ttc|pfb))['"]\s*not found/i,
    // ! I can't find file `foobar.sty'.
    /I can't find file [`'"]([^`'"]+)['"]/i,
    // ! LaTeX Error: File `foo.sty' not found on input line 3.
    /File\s+[`'"]([^`'"]+)['"]\s+not found on input line/i
];

/** Extract the name of a file xelatex reported as missing, if any. */
export function extractMissingFile(log: string): string | undefined {
    for (const re of MISSING_FILE_PATTERNS) {
        const match = log.match(re);
        if (match) {
            return match[1].trim();
        }
    }
    return undefined;
}

/** First line of the log that looks like a TeX error marker. */
function firstErrorLine(log: string): string | undefined {
    const line = log
        .split('\n')
        .map(l => l.trim())
        .find(l => l.startsWith('!') || /\bError\b/.test(l));
    return line || undefined;
}

/**
 * Return a bounded, human-readable excerpt around the first error so we never
 * echo the entire (potentially huge) transcript back to the client.
 */
export function buildExcerpt(log: string, max = 800): string {
    const idx = log.indexOf('!');
    const start = idx >= 0 ? Math.max(0, idx - 40) : 0;
    return log.slice(start, start + max).trim();
}

function hintForMissingFile(file: string): string {
    const apt = APT_PACKAGE_HINTS[file] || APT_PACKAGE_HINTS[file.toLowerCase()];
    if (apt) {
        return `The file "${file}" is missing. It ships in the "${apt}" TeX Live package - install it in the compile image (apt-get install ${apt}).`;
    }
    return `The file "${file}" is missing from the TeX Live installation. Add the matching texlive-* package to the compile image.`;
}

/** Interpret raw xelatex output and produce a structured, actionable error. */
export function parseLatexLog(log: string): LatexErrorInfo {
    const excerpt = buildExcerpt(log);

    const missingFile = extractMissingFile(log);
    if (missingFile) {
        return {
            kind: 'missing-file',
            missingFile,
            message: `LaTeX could not find required file "${missingFile}".`,
            hint: hintForMissingFile(missingFile),
            excerpt
        };
    }

    const undefinedMatch = log.match(/Undefined control sequence[\s\S]{0,200}?(\\([A-Za-z@]+))/i);
    if (undefinedMatch) {
        return {
            kind: 'undefined-control-sequence',
            message: `Undefined control sequence \\${undefinedMatch[1]}`,
            hint: 'The generated LaTeX used a command that is not defined. It may require a \\usepackage{...} or the model produced an invalid command.',
            excerpt
        };
    }

    if (/Emergency stop/i.test(log)) {
        return {
            kind: 'emergency-stop',
            message: 'LaTeX aborted with an emergency stop.',
            hint: 'Usually caused by the first error above (often a missing file or package).',
            excerpt
        };
    }

    if (/Font .* not loadable|Font shape .* undefined|fontspec error|cannot be found/i.test(log)) {
        return {
            kind: 'font',
            message: 'A required font could not be loaded.',
            hint: 'Install the matching font package (e.g. fonts-noto-cjk or texlive-fonts-extra) in the compile image.',
            excerpt
        };
    }

    // Overfull boxes are warnings, not failures. Only surface one as the cause
    // when the log contains no real fatal error marker (`! ...`); otherwise the
    // warning would mask the actual error further up the transcript.
    const hasFatalError = /^!\s/m.test(log);
    if (!hasFatalError && /Overfull \\[hv]box/i.test(log)) {
        return {
            kind: 'overfull',
            message: 'Overfull box detected during compilation.',
            hint: 'This is usually a warning rather than a fatal error.',
            excerpt
        };
    }

    return {
        kind: 'unknown',
        message: firstErrorLine(log) || 'LaTeX compilation failed.',
        hint: 'Check the log excerpt for the first error.',
        excerpt
    };
}
