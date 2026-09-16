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
# Production (multi-stage build, listens on host port 5004)
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml down
```

`docker-compose.yml` is the dev variant. Host port 5004 is forwarded by `~/tunnels.sh`.

## Architecture

- **Frontend**: Single-page app (`pages/index.vue`) with Monaco editor
- **Backend**: 3 API routes in `server/api/`:
  - `auth.post.ts` - Basic auth (demo gate: user `nikola`, password hashed with SHA256)
  - `llmgenerate.post.ts` - OpenRouter / DeepSeek LLM generation (provider picked per model)
  - `compiletex.post.ts` - LaTeX compilation via xelatex

## Key Files

- `nuxt.config.ts` - Nuxt config with monaco-editor module
- `assets/styles/main.scss` - Bootstrap SCSS import
- `Dockerfile` / `Dockerfile.dev` - Container images
- `docker-compose.yml` - Docker compose for dev
- `server/utils/latex.ts` - xelatex log parsing and error hints
- `server/utils/thinking.ts` - reasoning-effort mapping

## Secrets

- **Never hardcode API keys or credential hashes** in source, the `Dockerfile`,
  or committed docs. Use `.env` (gitignored); `.env.example` holds placeholders.
- The Docker image excludes `.env` (see `.dockerignore`); values are injected at
  runtime.
- If a secret is committed by mistake, rotate it and purge it from history with
  `git filter-repo --replace-text`.

## Environment Variables

- `OPENROUTER_KEY` - OpenRouter API key (get from openrouter.ai)
- `DEEPSEEK_KEY` - DeepSeek API key (get from platform.deepseek.com), used for native DeepSeek models
- Models defined in frontend (`pages/index.vue`); each entry carries a `provider` (`openrouter` or `deepseek`)