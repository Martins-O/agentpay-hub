#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

TARGET="${1:-all}"

case "$TARGET" in
  contracts)
    ( cd contracts && ./start.sh )
    ;;
  backend)
    ( cd backend && ./start.sh )
    ;;
  sdk)
    ( cd sdk && ./start.sh )
    ;;
  frontend)
    ( cd frontend && ./start.sh )
    ;;
  all)
    echo "[start] starting frontend..." && ( cd frontend && ./start.sh ) &
    frontend_pid=$!
    echo "[start] starting backend..." && ( cd backend && ./start.sh ) &
    backend_pid=$!
    wait $frontend_pid $backend_pid
    ;;
  *)
    echo "Usage: ./start.sh [contracts|backend|sdk|frontend|all]" >&2
    exit 1
    ;;
esac
