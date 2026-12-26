#!/usr/bin/env bash
# Start the assistant from this checkout on $PORT (8797), run a command against it, stop it.  evals/with.sh node evals/talk.mjs "question"
cd "$(dirname "$0")/.." || exit 1
mkdir -p evals/.cache
export PORT=${PORT:-8797} IAM_CLASSIFIER_PROVIDER=${IAM_CLASSIFIER_PROVIDER:-ollama} OLLAMA_MODEL=qwen3:4b ASSISTANT_DEBUG=1 ASSISTANT_TURNS_PER_SESSION=8
export DATABASE_PATH="$(mktemp -d)/with.db"; command -v cygpath >/dev/null && DATABASE_PATH=$(cygpath -m "$DATABASE_PATH")
(cd apps/server && exec node --import tsx src/index.ts) > evals/.cache/server-$PORT.log 2>&1 & server=$!
trap 'kill $server' EXIT
until curl -s -o /dev/null "http://127.0.0.1:$PORT/"; do sleep 0.5; done
"$@"
