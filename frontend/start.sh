#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v npm &> /dev/null; then
  echo "[start] npm is required. Install Node.js from https://nodejs.org/" >&2
  exit 1
fi

if [ -f .env.local ]; then
  echo "[start] Loading environment from .env.local"
  # shellcheck disable=SC2046
  export $(grep -v '^#' .env.local | xargs)
fi

echo "[start] Launching Next.js dev server..."
npm run dev
