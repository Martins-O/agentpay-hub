#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

printf '\n[setup] Contracts\n'
( cd contracts && ./setup.sh )

printf '\n[setup] Backend\n'
( cd backend && ./setup.sh )

printf '\n[setup] SDK\n'
( cd sdk && ./setup.sh )

printf '\n[setup] Frontend\n'
( cd frontend && ./setup.sh )

echo "[setup] All components prepared."
