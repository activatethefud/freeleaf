# FreeLeaf

A web-based LaTeX editor with LLM-powered generation. Built with Nuxt 3, Vue 3, and Monaco Editor.

## Features

- **Monaco Editor** - Full-featured LaTeX editing with syntax highlighting
- **LLM Integration** - Generate or iterate on LaTeX using OpenRouter models
- **Real-time Preview** - Auto-compiles LaTeX to PDF
- **Model Selection** - Choose from various OpenRouter models (including free options)
- **Logging** - Full activity logs for debugging

## Tech Stack

- **Frontend**: Nuxt 3 + Vue 3
- **Editor**: Monaco Editor (`nuxt-monaco-editor`)
- **Styling**: Bootstrap 5 (SCSS)
- **LLM**: OpenRouter API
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

Create a `.env` file with your OpenRouter API key:

```bash
OPENROUTER_KEY=your-key-here
```

Get your free API key at https://openrouter.ai

## Available Models

Free tier:
- Google Gemma 3 27B
- DeepSeek R1
- Qwen 3 32B

Paid options:
- Claude 3.5 Sonnet
- GPT-4o / GPT-4o Mini
- Llama 3.1 405B
- Mistral Large

Or use any custom OpenRouter model.

## Docker

### Development

```bash
docker-compose up --build
```

### Production

```bash
npm run build
docker-compose -f docker-compose.prod.yml up --build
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
├── pages/index.vue      # Main editor page
├── components/         # Vue components
│   └── BasicAuth.vue   # Auth gate
├── server/api/         # API routes
│   ├── auth.post.ts    # Authentication
│   ├── llmgenerate.post.ts  # LLM generation
│   └── compiletex.post.ts   # LaTeX compilation
├── tests/              # Test files
├── docker-compose.yml  # Development
└── docker-compose.prod.yml  # Production
```

## Default Credentials

Demo user: `nikola`  
Password: Configured server-side (contact owner)

## License

MIT