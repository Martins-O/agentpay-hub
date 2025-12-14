#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v npm &> /dev/null; then
  echo "[start] npm is required. Install Node.js from https://nodejs.org/" >&2
  exit 1
fi

echo "[start] Watching SDK build (tsc --watch)..."
npm run build -- --watch
