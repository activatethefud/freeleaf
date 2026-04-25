# FreeLeaf Architecture

## Tech Stack

- **Framework**: Nuxt 3 + Vue 3 (Composition API)
- **Editor**: Monaco Editor (`nuxt-monaco-editor`)
- **Styling**: Bootstrap 5 (SCSS)
- **Auth**: SHA256 hashed password via `@originjs/crypto-js-wasm`
- **LLM**: OpenAI API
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
| `/api/llmgenerate` | POST | Sends prompt to OpenAI, returns LaTeX |
| `/api/compiletex` | POST | Compiles LaTeX to PDF via xelatex, returns base64 |

## Data Flow

```
User Input → Monaco Editor → LLM Prompt → /api/llmgenerate → OpenAI
                                                              ↓
PDF Preview ← base64 PDF ← /api/compiletex ← LaTeX Source ←──┘
```

## Deployment

- Build: `npm run build` → `.output/`
- Dockerfile: Uses `texlive/texlive` image, runs `.output/server/index.mjs`
- Exposes: Port 3000