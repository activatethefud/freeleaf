# FreeLeaf

A web-based LaTeX editor with LLM-powered generation. Built with Nuxt 3, Vue 3, and Monaco Editor.

## Features

- **Monaco Editor** - Full-featured LaTeX editing with syntax highlighting
- **LLM Integration** - Generate or iterate on LaTeX using OpenRouter and DeepSeek models
- **Model Selection** - Choose from various models (including free options), per-provider
- **Thinking level** - Set reasoning effort (Default / Off / Low / Medium / High) for models that support it
- **Real-time Preview** - Auto-compiles LaTeX to PDF
- **Logging** - Full activity logs for debugging
- **Authentication** - Server-side sessions, scrypt-hashed passwords, local SQLite user store
- **Rate limiting** - Per-IP limits on the LLM, compile, and login endpoints
- **Hardened compile** - `xelatex` runs with shell escape disabled and a hard timeout

## Tech Stack

- **Frontend**: Nuxt 3 + Vue 3
- **Editor**: Monaco Editor (`nuxt-monaco-editor`)
- **Styling**: Bootstrap 5 (SCSS)
- **LLM**: OpenRouter + DeepSeek APIs
- **Auth**: HMAC-signed session cookies + scrypt password hashing
- **Storage**: SQLite via Node's built-in `node:sqlite` (no native deps) - **requires Node >= 24**
- **PDF**: XeLaTeX

## Quick Start

```bash
# Install dependencies (Node >= 24)
npm install

# Start development server
npm run dev
```

Open http://localhost:3000

## Configuration

Copy `.env.example` to `.env` and fill in the values:

| Variable | Description |
|----------|-------------|
| `OPENROUTER_KEY` | OpenRouter API key |
| `DEEPSEEK_KEY` | DeepSeek API key (native models) |
| `SESSION_SECRET` | Random secret used to sign session cookies (`openssl rand -hex 32`) |
| `SEED_USER` | Username created on first start (default `nikola`) |
| `SEED_PASSWORD` | Plaintext password for the seed user (hashed before storage) |
| `SEED_FORCE` | `true` refreshes the seed user's password on startup |
| `COOKIE_SECURE` | Set `true` when serving over HTTPS |
| `USERS_DB_PATH` | SQLite path (default `data/users.db`; Docker uses `/app/data/users.db`) |
| `RATE_LIMIT_MAX` / `RATE_LIMIT_WINDOW_MS` | Per-IP limit for LLM + compile endpoints |
| `LOGIN_RATE_LIMIT_MAX` / `LOGIN_RATE_LIMIT_WINDOW_MS` | Per-IP login-attempt limit |
| `XELATEX_TIMEOUT_MS` | Max compile time before the process is killed |
| `MAX_TEX_BYTES` | Max accepted `texSource` size |
| `PORT` | Server port |

## Authentication & users

- Users live in a small **local SQLite database** (`USERS_DB_PATH`). No credentials
  are hardcoded in the source.
- The browser sends **SHA-256(password)** as a transport digest; the server then
  applies **scrypt** before storing/verifying it, so the database never holds a
  recoverable secret.
- On first start the app seeds `SEED_USER`/`SEED_PASSWORD` (see
  `server/plugins/seed-users.ts`). Passwords are only ever stored hashed.
- Successful login issues an **HttpOnly, HMAC-signed session cookie**. All API
  routes except `/api/auth`, `/api/logout`, and `/api/session` require it
  (`server/middleware/auth.ts`).
- **Serve over HTTPS in production** and set `COOKIE_SECURE=true`. The transport
  digest protects the raw password, but the session cookie should still travel
  over TLS.

## Available Models

DeepSeek (native API):
- DeepSeek Flash (default)
- DeepSeek V4 Pro

OpenRouter - free tier:
- Google Gemma 4 31B
- NVIDIA Nemotron 3 Super 120B
- Z.ai GLM 5.2

OpenRouter - DeepSeek:
- DeepSeek V4.1 Flash
- DeepSeek V4 Pro
- DeepSeek V4 Flash

OpenRouter - paid options:
- Claude Opus 5 / Claude Sonnet 5
- GPT-6 Astra / GPT-5.6 Terra
- Gemini 3.8 Flash
- Grok 4.6
- Qwen 3.8 Max
- Kimi K3
- Mistral Medium 3.5
- Meta Muse Spark 1.3

Or use any custom OpenRouter model.

## Thinking level

When a model supports reasoning, a **Thinking level** selector appears under the
model dropdown. The choice is mapped to the provider-agnostic `reasoning.effort`
parameter (`off` -> `none`, otherwise passed through) and is only sent for models
flagged as reasoning-capable. `Default` omits the parameter entirely.

## Docker

### Production (recommended)

The multi-stage `Dockerfile` builds the Nuxt output and bundles it with a broad
TeX Live toolchain, so no host-side build is required. Secrets are read from the
environment at runtime (`.env` is excluded from the image via `.dockerignore`).

```bash
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml logs -f
docker compose -f docker-compose.prod.yml down
```

The app is published on host port **5004** (container listens on 3000). That host
port is forwarded by `~/tunnels.sh` (`remote :5004 -> localhost:5004`).

The production service runs hardened: non-root user, read-only root filesystem,
`tmpfs` for `/tmp`, `no-new-privileges`, all capabilities dropped, CPU/memory
limits, and a persistent named volume for the SQLite database.

### Development

```bash
npm run dev            # Local, at http://localhost:3000
# or in Docker:
docker compose up --build
```

The dev service reads the same `.env` as local development and keeps its SQLite
database in the `freeleaf-dev-data` volume, so it never lands in the working
tree. It is published on host port **5007**.

## Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm run build:tmp` | Build in a throwaway `/tmp` dir (keeps `node_modules`/output out of the repo) |
| `npm run preview` | Preview production build |
| `npm run test` | Run tests (watch mode) |
| `npm run test:run` | Run tests once |
| `npm run test:tmp` | Build + test once inside `/tmp` (see below) |

### Building off-tree

To avoid filling the working directory with `node_modules`/`.nuxt`/`.output`, run
the build (and tests) in `/tmp`:

```bash
npm run build:tmp   # npm ci + nuxt build in a temporary dir, then removed
npm run test:tmp    # same, plus npm run test:run
```

Set `FREELEAF_BUILD_DIR=/tmp/freeleaf` to keep the directory around instead of
deleting it. `.env` is deliberately not copied into the temp tree.

## Testing

```bash
npm run test:run
```

> Node >= 24 is required (`node:sqlite`).

## Project Structure

```
├── pages/index.vue          # Main editor page
├── components/
│   └── BasicAuth.vue        # Login gate (session-aware)
├── server/
│   ├── api/                 # API routes
│   │   ├── auth.post.ts     # Login -> session cookie
│   │   ├── logout.post.ts   # Clear session
│   │   ├── session.get.ts   # Auth probe
│   │   ├── llmgenerate.post.ts
│   │   └── compiletex.post.ts
│   ├── middleware/
│   │   └── auth.ts          # Fail-closed API auth guard
│   ├── plugins/
│   │   └── seed-users.ts    # Seed the local user DB from env
│   └── utils/
│       ├── users.ts         # SQLite user store + scrypt hashing
│       ├── session.ts       # HMAC-signed session tokens
│       ├── auth.ts          # Auth helpers / public-path rules
│       ├── security.ts      # Rate limiting wired to requests
│       ├── rateLimit.ts     # Sliding-window limiter
│       ├── compile.ts       # xelatex args + limits
│       ├── latex.ts         # LaTeX log parsing + hints
│       └── thinking.ts      # reasoning-effort mapping
├── tests/                   # Test files
├── Dockerfile               # Multi-stage production image
├── .dockerignore
├── docker-compose.yml       # Development
└── docker-compose.prod.yml  # Production (hardened)
```

## Security

- **Never commit secrets.** API keys and credentials belong in `.env`
  (gitignored); `.env.example` holds placeholders only.
- Passwords are stored as scrypt hashes in the local DB - never in source.
- All expensive API routes require a valid session (`server/middleware/auth.ts`)
  and are rate limited.
- `xelatex` runs with `-no-shell-escape` and a hard timeout; the container runs
  unprivileged with a read-only root filesystem.
- If a secret ever lands in git, **rotate it immediately**, then purge it from
  history with [`git-filter-repo`](https://github.com/newren/git-filter-repo):

  ```bash
  printf 'THE_SECRET==>REMOVED\n' > /tmp/replace.txt
  git filter-repo --replace-text /tmp/replace.txt --force
  ```

## License

MIT
