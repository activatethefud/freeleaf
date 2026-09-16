# FreeLeaf Architecture

## Tech Stack

- **Framework**: Nuxt 3 + Vue 3 (Options API)
- **Editor**: Monaco Editor (`nuxt-monaco-editor`)
- **Styling**: Bootstrap 5 (SCSS)
- **Auth**: SHA256 hashed password via `@originjs/crypto-js-wasm`
- **LLM**: OpenRouter API
- **PDF**: xelatex

## Components

| Component | Purpose |
|-----------|---------|
| `app.vue` | Root component, wraps with BasicAuth |
| `pages/index.vue` | Main editor with Monaco, LLM input, PDF preview |
| `components/BasicAuth.vue` | Demo auth gate (hardcoded user `nikola`) |

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth` | POST | Validates username + SHA256 hashed password |
| `/api/llmgenerate` | POST | Sends prompt to OpenRouter, returns LaTeX |
| `/api/compiletex` | POST | Compiles LaTeX to PDF via xelatex, returns base64 |

## Data Flow

```
User Input → Monaco Editor → LLM Prompt → /api/llmgenerate → OpenRouter
                                                              ↓
PDF Preview ← base64 PDF ← /api/compiletex ← LaTeX Source ←──┘
```

## Features

- **Model Selection**: Dropdown to choose from available OpenRouter models
- **Iteration**: "LLM Iterate" button includes current LaTeX as context for follow-up prompts
- **Thinking level**: Per-model reasoning effort, mapped to `reasoning.effort` (see `server/utils/thinking.ts`)

## Deployment

- Build: `npm run build` → `.output/`
- Dockerfile: Uses `node:20-slim` + texlive-xetex, runs `.output/server/index.mjs`
- Exposes: Port 3000