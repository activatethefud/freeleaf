# FreeLeaf

Nuxt 3 + Vue 3 LaTeX editor with LLM generation.

## Commands

```bash
npm run dev        # Start dev server at http://localhost:3000
npm run build     # Production build
npm run preview   # Preview production build
npm run test      # Run tests in watch mode
npm run test:run  # Run tests once
```

## Docker

```bash
docker-compose up --build    # Build and start
docker-compose up            # Start (after first build)
docker-compose down         # Stop
```

## Architecture

- **Frontend**: Single-page app (`pages/index.vue`) with Monaco editor
- **Backend**: 3 API routes in `server/api/`:
  - `auth.post.ts` - Basic auth (demo gate: user `nikola`, password hashed with SHA256)
  - `llmgenerate.post.ts` - OpenRouter LLM generation
  - `compiletex.post.ts` - LaTeX compilation via xelatex

## Key Files

- `nuxt.config.ts` - Nuxt config with monaco-editor module
- `assets/styles/main.scss` - Bootstrap SCSS import
- `Dockerfile` / `Dockerfile.dev` - Container images
- `docker-compose.yml` - Docker compose for dev

## Environment Variables

- `OPENROUTER_KEY` - OpenRouter API key (get from openrouter.ai)
- Models defined in frontend (`pages/index.vue`)