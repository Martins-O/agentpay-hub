#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v forge &> /dev/null; then
  echo "[setup] Foundry (forge) is required. Install from https://book.getfoundry.sh/" >&2
  exit 1
fi

echo "[setup] Installing contract dependencies..."
forge install

echo "[setup] Building contracts..."
forge build
