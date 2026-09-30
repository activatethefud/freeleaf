# FreeLeaf

Nuxt 3 + Vue 3 LaTeX editor with LLM generation, server-side auth, and a local
SQLite user store.

## Requirements

- **Node.js >= 24** (uses the built-in `node:sqlite`; no native deps)

## Commands

```bash
npm run dev        # Start dev server at http://localhost:3000
npm run build      # Production build
npm run build:tmp  # Build in a throwaway /tmp dir (no node_modules in the repo)
npm run preview    # Preview production build
npm run test       # Run tests in watch mode
npm run test:run   # Run tests once
npm run test:tmp   # Build + test once inside /tmp
```

## Docker

```bash
# Production (multi-stage build, hardened, listens on host port 5004)
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml down
```

`docker-compose.yml` is the dev variant. Host port 5004 is forwarded by `~/tunnels.sh`.

## Architecture

- **Frontend**: Single-page app (`pages/index.vue`) with Monaco editor.
- **Auth**: `components/BasicAuth.vue` (login gate) + `server/middleware/auth.ts`
  (fail-closed guard) + HMAC-signed session cookies (`server/utils/session.ts`).
- **Users**: local SQLite store with scrypt hashing (`server/utils/users.ts`),
  seeded on first start by `server/plugins/seed-users.ts`.
- **Backend API**:
  - `auth.post.ts` - verify credentials, issue a session cookie
  - `logout.post.ts` / `session.get.ts` - clear / probe the session
  - `llmgenerate.post.ts` - OpenRouter / DeepSeek generation (rate limited)
  - `compiletex.post.ts` - xelatex compilation (rate limited, timeout, no shell escape)

## Key Files

- `nuxt.config.ts` - Nuxt config with monaco-editor module
- `assets/styles/main.scss` - Bootstrap SCSS import
- `Dockerfile` / `Dockerfile.dev` - Container images
- `docker-compose.yml` - Docker compose for dev
- `server/utils/users.ts` - user DB + password hashing
- `server/utils/session.ts` - session tokens
- `server/utils/security.ts` / `rateLimit.ts` - request guards / limiter
- `server/utils/latex.ts` - xelatex log parsing and error hints
- `server/utils/thinking.ts` - reasoning-effort mapping
- `server/utils/compile.ts` - xelatex args and limits

## Environment Variables

- `OPENROUTER_KEY` - OpenRouter API key (get from openrouter.ai)
- `DEEPSEEK_KEY` - DeepSeek API key (get from platform.deepseek.com), used for native DeepSeek models
- `SESSION_SECRET` - secret used to sign session cookies
- `SEED_USER` / `SEED_PASSWORD` - user seeded into the DB on first start
- `COOKIE_SECURE` - `true` when serving over HTTPS
- `USERS_DB_PATH` - SQLite database path
- `RATE_LIMIT_MAX` / `RATE_LIMIT_WINDOW_MS` / `LOGIN_RATE_LIMIT_MAX` / `LOGIN_RATE_LIMIT_WINDOW_MS`
- `XELATEX_TIMEOUT_MS` / `MAX_TEX_BYTES`
- Models defined in frontend (`pages/index.vue`); each entry carries a `provider` (`openrouter` or `deepseek`) and a `thinking` flag

## Secrets

- **Never hardcode API keys, passwords, or password hashes** in source, the
  `Dockerfile`, or committed docs. Use `.env` (gitignored); `.env.example` holds
  placeholders only.
- Passwords are hashed (SHA-256 transport digest -> scrypt) before storage; the
  database never contains a recoverable secret.
- The Docker image excludes `.env` (see `.dockerignore`); values are injected at
  runtime.
- If a secret is committed by mistake, rotate it and purge it from history with
  `git filter-repo --replace-text`.
