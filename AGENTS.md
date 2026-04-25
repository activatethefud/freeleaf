# FreeLeaf

Nuxt 3 + Vue 3 LaTeX editor with LLM generation.

## Commands

```bash
npm run dev      # Start dev server at http://localhost:3000
npm run build    # Production build
npm run preview # Preview production build
```

## Architecture

- **Frontend**: Single-page app (`pages/index.vue`) with Monaco editor
- **Backend**: 3 API routes in `server/api/`:
  - `auth.post.ts` - Basic auth (demo gate: user `nikola`, password hashed with SHA256)
  - `llmgenerate.post.ts` - OpenAI LLM generation
  - `compiletex.post.ts` - LaTeX compilation via xelatex

## Key Files

- `nuxt.config.ts` - Nuxt config with monaco-editor module
- `assets/styles/main.scss` - Bootstrap SCSS import
- `Dockerfile` - Deploys `.output` to port 3000

## Dependencies

- `xelatex` required on system for PDF compilation
- OpenAI env vars: `OPENAI_KEY`, `OPENAI_GPT_MODEL` (see `.env`)