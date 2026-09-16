# FreeLeaf

A web-based LaTeX editor with LLM-powered generation. Built with Nuxt 3, Vue 3, and Monaco Editor.

## Features

- **Monaco Editor** - Full-featured LaTeX editing with syntax highlighting
- **LLM Integration** - Generate or iterate on LaTeX using OpenRouter models
- **Real-time Preview** - Auto-compiles LaTeX to PDF
- **Model Selection** - Choose from various OpenRouter models (including free options)
- **Thinking level** - Set reasoning effort (Default / Off / Low / Medium / High) for models that support it
- **Logging** - Full activity logs for debugging

## Thinking level

When a model supports reasoning, a **Thinking level** selector appears under the
model dropdown. The choice is mapped to the provider-agnostic
`reasoning.effort` parameter (`off` -> `none`, otherwise passed through) and is
only sent for models flagged as reasoning-capable, so it never breaks models
that don't support it. `Default` omits the parameter entirely.

Applicability is declared per model in `pages/index.vue` (`thinking: true`),
mirroring the `reasoning` capability reported by OpenRouter's model metadata.

## Tech Stack

- **Frontend**: Nuxt 3 + Vue 3
- **Editor**: Monaco Editor (`nuxt-monaco-editor`)
- **Styling**: Bootstrap 5 (SCSS)
- **LLM**: OpenRouter + DeepSeek APIs
- **PDF**: XeLaTeX

## Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

Open http://localhost:3000

## Configuration

Create a `.env` file with your API keys:

```bash
# OpenRouter (get a key at https://openrouter.ai)
OPENROUTER_KEY=your-openrouter-key-here

# DeepSeek (get a key at https://platform.deepseek.com)
DEEPSEEK_KEY=your-deepseek-key-here
```

The app supports two providers, selected per-model:
- **OpenRouter** - broad model catalog (`provider/model` IDs)
- **DeepSeek** - DeepSeek's native API (`deepseek-flash`, `deepseek-v4-pro`)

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

## Docker

### Production (recommended)

The multi-stage `Dockerfile` builds the Nuxt output and bundles it with
`texlive-xetex`, so no host-side build is required. Secrets are read from
`.env` at runtime (the file is excluded from the image via `.dockerignore`).

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

The app is published on host port **5004** (container listens on 3000).
That host port is already forwarded by `~/tunnels.sh`
(`remote :5004 -> localhost:5004`):

```bash
docker compose -f docker-compose.prod.yml logs -f   # follow logs
docker compose -f docker-compose.prod.yml down      # stop
```

### Development

```bash
docker compose up --build
```

## Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm run preview` | Preview production build |
| `npm run test` | Run tests (watch mode) |
| `npm run test:run` | Run tests once |

## Testing

```bash
npm run test:run
```

## Project Structure

```
├── pages/index.vue          # Main editor page
├── components/              # Vue components
│   └── BasicAuth.vue        # Auth gate
├── server/
│   ├── api/                 # API routes
│   │   ├── auth.post.ts     # Authentication
│   │   ├── llmgenerate.post.ts  # LLM generation (OpenRouter/DeepSeek)
│   │   ├── compiletex.post.ts   # LaTeX compilation
│   │   └── hash.get.ts      # SHA256 helper for credentials
│   └── utils/
│       ├── latex.ts         # LaTeX log parsing + actionable hints
│       └── thinking.ts      # reasoning-effort mapping
├── tests/                   # Test files
├── Dockerfile               # Multi-stage production image
├── .dockerignore            # Keeps .env & build junk out of the image
├── docker-compose.yml       # Development
└── docker-compose.prod.yml  # Production
```

## Security

- **Never commit secrets.** API keys and password hashes belong in `.env`,
  which is gitignored. `.env.example` shows the expected variables with
  placeholders only - copy it and fill in real values locally.
- The Docker image excludes `.env` via `.dockerignore`; secrets are injected at
  runtime by `docker-compose`.
- The demo credential hash in `.env.example` is a placeholder, not a real value.
- If a secret ever lands in git, **rotate it immediately**, then purge it from
  history with e.g.
  [`git-filter-repo`](https://github.com/newren/git-filter-repo):

  ```bash
  printf 'THE_SECRET==>REMOVED\n' > /tmp/replace.txt
  git filter-repo --replace-text /tmp/replace.txt --force
  ```

## Default Credentials

Demo user: `nikola`  
Password: Configured server-side (contact owner)

## License

MIT