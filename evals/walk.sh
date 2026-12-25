#!/usr/bin/env bash
# Start the assistant from this checkout, walk its pathways, stop it.   evals/walk.sh [paths.mjs options]
cd "$(dirname "$0")/.." || exit 1
port=${PORT:-8794}; mkdir -p evals/.cache
export PORT=$port IAM_CLASSIFIER_PROVIDER=${IAM_CLASSIFIER_PROVIDER:-ollama} OLLAMA_MODEL=qwen3:4b ASSISTANT_DEBUG=1 ASSISTANT_TURNS_PER_SESSION=8
export DATABASE_PATH="$(mktemp -d)/walk.db"; command -v cygpath >/dev/null && DATABASE_PATH=$(cygpath -m "$DATABASE_PATH")
(cd apps/server && exec node --import tsx src/index.ts) > evals/.cache/server-$port.log 2>&1 & server=$!
trap 'kill $server' EXIT
until curl -s -o /dev/null "http://127.0.0.1:$port/"; do sleep 0.5; done
node evals/paths.mjs --api "http://127.0.0.1:$port/api" "$@"
