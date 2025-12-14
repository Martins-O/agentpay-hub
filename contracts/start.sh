#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v forge &> /dev/null; then
  echo "[start] Foundry (forge) is required. Install from https://book.getfoundry.sh/" >&2
  exit 1
fi

echo "[start] Running forge test..."
forge test
