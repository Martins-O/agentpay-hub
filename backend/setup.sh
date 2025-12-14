#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v mvn &> /dev/null; then
  echo "[setup] Maven is required. Install from https://maven.apache.org/" >&2
  exit 1
fi

echo "[setup] Resolving backend dependencies..."
mvn -q dependency:go-offline

echo "[setup] Building backend jar..."
mvn -q clean package
