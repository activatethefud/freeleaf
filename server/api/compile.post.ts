// server/api/compile.post.ts
import { defineEventHandler, readBody, setHeader, createError } from 'h3'
import { promises as fs } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { spawn } from 'child_process'
import { v4 as uuidv4 } from 'uuid'

export default defineEventHandler(async (event) => {
  // 1) pull the LaTeX source from the request
  const { tex } = await readBody<{ tex?: string }>(event)
  if (!tex) {
    throw createError({ statusCode: 400, statusMessage: "POST JSON must have a 'tex' field" })
  }

  // 2) make a unique temp directory
  const id = uuidv4()
  const workdir = join(tmpdir(), 'latex-' + id)
  await fs.mkdir(workdir, { recursive: true })

  // 3) write the .tex file
  const texFile = join(workdir, 'input.tex')
  await fs.writeFile(texFile, tex)

  // 4) run pdflatex
  await new Promise<void>((resolve, reject) => {
    const proc = spawn('pdflatex', [
      '-interaction=nonstopmode',
      '-halt-on-error',
      'input.tex'
    ], {
      cwd: workdir,
      stdio: ['ignore','pipe','pipe']
    })

    let stdout = '', stderr = ''
    proc.stdout?.on('data', d => { stdout += d.toString() })
    proc.stderr?.on('data', d => { stderr += d.toString() })

    // timeout / safety kill after e.g. 10s
    const timer = setTimeout(() => {
      proc.kill('SIGKILL')
      reject(new Error('pdflatex timeout'))
    }, 10_000)

    proc.on('exit', (code) => {
      clearTimeout(timer)
      if (code === 0) {
        resolve()
      } else {
        reject(new Error(
          'pdflatex failed (exit ' + code + ')\n' +
          'STDOUT:\n' + stdout + '\nSTDERR:\n' + stderr
        ))
      }
    })
  })

  // 5) read the PDF back
  const pdfPath = join(workdir, 'input.pdf')
  let pdf: Buffer
  try {
    pdf = await fs.readFile(pdfPath)
  } catch (e) {
    throw createError({ statusCode: 500, statusMessage: 'Could not read PDF: ' + (e as any).message })
  }

  // 6) cleanup temp folder (fire-and-forget)
  fs.rm(workdir, { recursive: true, force: true }).catch(()=>{})

  // 7) stream PDF back to client
  setHeader(event, 'Content-Type', 'application/pdf')
  return pdf
})
