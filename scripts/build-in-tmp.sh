#!/usr/bin/env bash
#
# Build FreeLeaf in a throwaway directory under /tmp so the source tree is never
# polluted with node_modules/.nuxt/.output (and no secrets from .env are copied).
#
# Usage:
#   scripts/build-in-tmp.sh            # npm ci + npm run build
#   scripts/build-in-tmp.sh --test     # ... then npm run test:run
#   FREELEAF_BUILD_DIR=/tmp/freeleaf scripts/build-in-tmp.sh   # fixed dir (kept, no --delete)

set -euo pipefail

command -v rsync >/dev/null 2>&1 || {
    echo "[freeleaf] rsync is required" >&2
    exit 1
}

src_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"

keep_dir="${FREELEAF_BUILD_DIR:-}"
if [[ -n "$keep_dir" ]]; then
    work_dir="$keep_dir"
    mkdir -p "$work_dir"
else
    work_dir="$(mktemp -d "${TMPDIR:-/tmp}/freeleaf-build.XXXXXX")"
    trap 'rm -rf "$work_dir"' EXIT
fi

echo "[freeleaf] building in $work_dir"

rsync_args=(
    -a
    --exclude node_modules
    --exclude .nuxt
    --exclude .output
    --exclude .git
    --exclude data
    --exclude .env
)
# Only mirror-delete when we own the (freshly created) directory.
if [[ -z "$keep_dir" ]]; then
    rsync_args+=(--delete)
fi

rsync "${rsync_args[@]}" "$src_dir"/ "$work_dir"/

cd "$work_dir"

# --include=dev so the Nuxt/Vitest build tooling is present even if the caller
# has NODE_ENV=production set.
if [[ -f package-lock.json ]]; then
    npm ci --include=dev
else
    npm install --include=dev
fi

npm run build

if [[ "${1:-}" == "--test" ]]; then
    npm run test:run
fi

echo "[freeleaf] build complete: $work_dir"
