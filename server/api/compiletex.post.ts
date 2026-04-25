import { promises as fs } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { spawn } from 'child_process';
import { v4 as uuidv4 } from 'uuid'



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

    function compileDocument() {
        return new Promise<{stdout: string, stderr: string}>((resolve, reject) => {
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

            proc.on('exit', (code) => {
                if(code === 0) {
                    resolve({ stdout, stderr });
                } else {
                    reject(new Error(
                        'xelatex failed (exit ' + code + ')\n' +
                        'STDOUT:\n' + stdout + 'STDERR:\n' + stderr
                    ))
                }

            })
        })
    }

    const has_table_of_contents = texSource.search("tableofcontents") != -1;

    if(has_table_of_contents) {
        // Double compile pass for table of contents
        await compileDocument();
    }

    let stdout = '';
    let stderr = '';
    try {
        const result = await compileDocument();
        stdout = result.stdout;
        stderr = result.stderr;
    } catch (e) {
        const errorInfo = {
            message: (e as Error).message,
            stdout: stdout,
            stderr: stderr
        };
        throw createError({
            statusCode: 500,
            statusMessage: JSON.stringify(errorInfo)
        });
    }

    const pdfPath = join(workdir, 'input.pdf');
    let pdf : Buffer;
    try {
        pdf = await fs.readFile(pdfPath);
    }
    catch(e) {
        throw createError({statusCode: 500, statusMessage: "Could not read PDF: " + (e as any).message});
    }

    fs.rm(workdir, {recursive:true, force: true}).catch(() => {});
    return pdf.toString("base64");
})