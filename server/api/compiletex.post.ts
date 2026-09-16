import { promises as fs } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { spawn } from 'child_process';
import { v4 as uuidv4 } from 'uuid'
import { parseLatexLog } from '../utils/latex'
import { buildXelatexArgs, getMaxTexBytes, getXelatexTimeoutMs } from '../utils/compile'
import { enforceRateLimit } from '../utils/security'

interface XelatexResult {
    code: number;
    stdout: string;
    stderr: string;
    timedOut: boolean;
}

export default defineEventHandler(async (event) => {
    enforceRateLimit(event, 'compile')

    const { texSource } = await readBody<{ texSource?: string }>(event);

    if (!texSource || typeof texSource !== 'string') {
        throw createError({ statusCode: 400, statusMessage: "Json must contain a non-empty \"texSource\" string" });
    }

    const maxBytes = getMaxTexBytes();
    if (Buffer.byteLength(texSource, 'utf8') > maxBytes) {
        throw createError({ statusCode: 413, statusMessage: `texSource is too large (limit ${maxBytes} bytes)` });
    }

    const id = uuidv4();
    const workdir = join(tmpdir(), "latex-" + id);
    await fs.mkdir(workdir, {recursive:true});

    const texFilePath = join(workdir, "input.tex");
    await fs.writeFile(texFilePath, texSource);

    const cleanup = () => fs.rm(workdir, {recursive:true, force: true}).catch(() => {});
    const timeoutMs = getXelatexTimeoutMs();

    function compileDocument(): Promise<XelatexResult> {
        return new Promise<XelatexResult>((resolve) => {
            const proc = spawn('xelatex', buildXelatexArgs(), {
                cwd: workdir,
                stdio: ['ignore','pipe','pipe']
            })

            let stdout = '';
            let stderr = '';
            let timedOut = false;
            let settled = false;

            const finish = (code: number) => {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                resolve({ code, stdout, stderr, timedOut });
            };

            // Hard timeout so a malicious/complex document cannot hang the worker.
            const timer = setTimeout(() => {
                timedOut = true;
                proc.kill('SIGKILL');
            }, timeoutMs);

            proc.stdout?.on('data', d => { stdout += d.toString() });
            proc.stderr?.on('data', d => { stderr += d.toString() });

            proc.on('error', (err) => {
                stderr += '\n' + err.message;
                finish(127);
            });

            proc.on('exit', (code) => finish(code ?? 1));
        })
    }

    const has_table_of_contents = texSource.includes("tableofcontents");

    if(has_table_of_contents) {
        // First pass populates the .toc/.aux files; best-effort.
        await compileDocument();
    }

    const result = await compileDocument();

    if (result.timedOut) {
        await cleanup();
        throw createError({
            statusCode: 422,
            statusMessage: JSON.stringify({
                kind: 'timeout',
                message: `LaTeX compilation timed out after ${timeoutMs} ms.`,
                hint: 'The document is too large/complex or contains an infinite loop.'
            })
        });
    }

    if (result.code !== 0) {
        const combined = result.stdout + '\n' + result.stderr;
        const info = parseLatexLog(combined);
        await cleanup();

        throw createError({
            statusCode: 422,
            statusMessage: JSON.stringify({
                message: info.message,
                hint: info.hint,
                kind: info.kind,
                missingFile: info.missingFile,
                stdout: result.stdout,
                stderr: result.stderr,
                excerpt: info.excerpt
            })
        });
    }

    const pdfPath = join(workdir, 'input.pdf');
    let pdf : Buffer;
    try {
        pdf = await fs.readFile(pdfPath);
    }
    catch(e) {
        await cleanup();
        throw createError({statusCode: 500, statusMessage: "Could not read PDF: " + (e as any).message});
    }

    cleanup();
    return pdf.toString("base64");
})
