# syntax=docker/dockerfile:1

# ---------- Build stage ----------
FROM node:20-slim AS builder
WORKDIR /app

# Build tooling (git/ca-certificates cover packages that fetch over git)
RUN apt-get update \
    && apt-get install -y --no-install-recommends git ca-certificates \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

# Install dependencies (includes devDependencies needed for the build)
COPY package.json package-lock.json ./
RUN npm ci

# Build the Nuxt/Nitro production output
COPY . .
RUN npm run build

# ---------- Runtime stage ----------
FROM node:20-slim AS runner
WORKDIR /app

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000

# LaTeX toolchain for /api/compiletex (xelatex). A broad TeX Live set is
# installed so LLM-generated documents using common packages (ctex/CJK,
# tikz, biblatex, science, publisher classes, ...) compile out of the box.
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        texlive-xetex \
        texlive-latex-extra \
        texlive-fonts-recommended \
        texlive-science \
        texlive-pictures \
        texlive-pstricks \
        texlive-bibtex-extra \
        texlive-publishers \
        texlive-plain-generic \
        texlive-luatex \
        texlive-lang-chinese \
        texlive-lang-japanese \
        texlive-lang-korean \
        texlive-lang-cyrillic \
        texlive-lang-other \
        fonts-noto-cjk \
        fonts-dejavu \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

# Only the built server + public assets (Nitro bundles server deps into .output)
COPY --from=builder /app/.output ./.output

EXPOSE 3000

CMD ["node", ".output/server/index.mjs"]
