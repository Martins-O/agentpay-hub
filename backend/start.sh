#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v mvn &> /dev/null; then
  echo "[start] Maven is required. Install from https://maven.apache.org/" >&2
  exit 1
fi

echo "[start] Starting Spring Boot application..."
mvn spring-boot:run
