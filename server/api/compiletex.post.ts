import { promises as fs } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { spawn } from 'child_process';
import { v4 as uuidv4 } from 'uuid'
import { parseLatexLog } from '../utils/latex'

interface XelatexResult {
    code: number;
    stdout: string;
    stderr: string;
}

export default defineEventHandler(async (event) => {
    const { texSource } = await readBody(event);

    if(!texSource) {
        throw createError({statusCode: 400, statusMessage: "Json must contain field texSource"});
    }

    const id = uuidv4();
    const workdir = join(tmpdir(), "latex-" + id);
    await fs.mkdir(workdir, {recursive:true});

    const texFilePath = join(workdir, "input.tex");
    await fs.writeFile(texFilePath, texSource);

    const cleanup = () => fs.rm(workdir, {recursive:true, force: true}).catch(() => {});

    function compileDocument(): Promise<XelatexResult> {
        return new Promise<XelatexResult>((resolve) => {
            const proc = spawn('xelatex', [
                '-interaction=nonstopmode',
                '-halt-on-error',
                'input.tex'
            ],{
                cwd: workdir,
                stdio: ['ignore','pipe','pipe']
            })

            let stdout = '';
            let stderr = '';
            proc.stdout?.on('data', d => { stdout += d.toString() });
            proc.stderr?.on('data', d => { stderr += d.toString() });

            // Never reject: we always want the captured output for diagnostics.
            proc.on('error', (err) => {
                resolve({ code: 127, stdout, stderr: stderr + '\n' + err.message });
            });

            proc.on('exit', (code) => {
                resolve({ code: code ?? 1, stdout, stderr });
            })
        })
    }

    const has_table_of_contents = texSource.search("tableofcontents") != -1;

    if(has_table_of_contents) {
        // First pass populates the .toc/.aux files; best-effort.
        await compileDocument();
    }

    const result = await compileDocument();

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
