#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v npm &> /dev/null; then
  echo "[setup] npm is required. Install Node.js from https://nodejs.org/" >&2
  exit 1
fi

echo "[setup] Installing SDK dependencies..."
npm install

echo "[setup] Building SDK..."
npm run build
