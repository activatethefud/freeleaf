# FreeLeaf Architecture

## Tech Stack

- **Framework**: Nuxt 3 + Vue 3 (Options API)
- **Editor**: Monaco Editor (`nuxt-monaco-editor`)
- **Styling**: Bootstrap 5 (SCSS)
- **Auth**: HMAC-signed session cookies; scrypt password hashing; local SQLite user store (`node:sqlite`)
- **LLM**: OpenRouter + DeepSeek APIs (provider chosen per model)
- **PDF**: xelatex (shell escape disabled, hard timeout)
- **Runtime**: Node.js >= 24

## Components

| Component | Purpose |
|-----------|---------|
| `app.vue` | Root component, wraps pages with `BasicAuth` |
| `pages/index.vue` | Main editor with Monaco, model/thinking selectors, LLM input, PDF preview, logout |
| `components/BasicAuth.vue` | Session-aware login gate (probes `/api/session`, posts to `/api/auth`) |

## Server modules

| File | Purpose |
|------|---------|
| `server/middleware/auth.ts` | Fail-closed auth guard for all `/api/*` routes except auth/logout/session |
| `server/plugins/seed-users.ts` | Seeds `SEED_USER`/`SEED_PASSWORD` into the DB on first start |
| `server/utils/users.ts` | SQLite user store, scrypt hashing, constant-time verification |
| `server/utils/session.ts` | HMAC-signed session tokens + cookie/secret config |
| `server/utils/auth.ts` | `requireAuth`, public-path rules |
| `server/utils/security.ts` | `enforceRateLimit` wired to H3 events |
| `server/utils/rateLimit.ts` | Sliding-window rate limiter |
| `server/utils/compile.ts` | xelatex args + timeout/size limits |
| `server/utils/latex.ts` | xelatex log parsing and actionable error hints |
| `server/utils/thinking.ts` | reasoning-effort mapping |

## API Endpoints

| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/api/auth` | POST | public | Verify credentials, set session cookie |
| `/api/logout` | POST | public | Clear session cookie |
| `/api/session` | GET | public | Return `{ authenticated, username }` |
| `/api/llmgenerate` | POST | session | Send prompt to OpenRouter/DeepSeek, return LaTeX |
| `/api/compiletex` | POST | session | Compile LaTeX to PDF via xelatex, return base64 |

## Data Flow

```
Login:  Browser --SHA256(pw)--> /api/auth --> SQLite (scrypt verify) --> Set-Cookie (HMAC session)
Edit:   Monaco --> /api/llmgenerate (session + rate limit) --> provider --> LaTeX
Preview:/api/compiletex (session + rate limit) --> xelatex (timeout, no shell escape) --> base64 PDF
```

## Security Properties

- No credentials in source; users live in the local SQLite DB (scrypt hashes).
- The browser only ever sends `SHA-256(password)`; the server applies scrypt.
- Every expensive route requires a valid session and is rate limited per IP.
- `xelatex` runs with `-no-shell-escape` and is killed after `XELATEX_TIMEOUT_MS`.
- Production container: non-root, read-only rootfs, tmpfs `/tmp`, all caps
  dropped, `no-new-privileges`, CPU/memory limits, persistent DB volume.

## Deployment

- Build: `npm run build` -> `.output/`
- Dockerfile: multi-stage `node:24-slim` + TeX Live, runs `.output/server/index.mjs`
- Compose: `docker-compose.prod.yml` (host port 5004 -> container 3000)
