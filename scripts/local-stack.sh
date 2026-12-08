#!/usr/bin/env bash
# Run the integrated assistant locally: Python Discovery service, then the assistant and its UI.
# Usage: scripts/local-stack.sh start | stop | status | start-python | stop-python
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PYTHON_REPO="${IAM_PYTHON_REPO:-$ROOT/../iam-data-chatbot}"
PYTHON_PORT="${IAM_PYTHON_PORT:-8000}"
PORT="${PORT:-8788}"
RUN="$ROOT/.run"
umask 077
mkdir -p "$RUN"

running() { [ -f "$RUN/$1.pid" ] && kill -0 "$(cat "$RUN/$1.pid")" 2>/dev/null; }
require_free() {
  if lsof -nP -iTCP:"$1" -sTCP:LISTEN >/dev/null 2>&1; then
    echo "Port $1 is already in use by another process; nothing was stopped." >&2
    exit 1
  fi
}
# wait_for <name> <seconds> <command...>
wait_for() {
  local name="$1" limit="$2" i
  shift 2
  for ((i = 0; i < limit; i++)); do
    if "$@" >/dev/null 2>&1; then echo "$name: ready"; return; fi
    running "$name" || break
    sleep 1
  done
  echo "$name did not become ready; see $RUN/$name.log" >&2
  exit 1
}
python_ready() { curl -fsS -m 2 "http://127.0.0.1:$PYTHON_PORT/health" | grep -q '"status":"ready"'; }
web_ready() { curl -fsS -m 4 "http://127.0.0.1:$PORT/api/status"; }

start_python() {
  if running python; then echo "python: already running"; return; fi
  require_free "$PYTHON_PORT"
  [ -x "$PYTHON_REPO/.venv/bin/uvicorn" ] || { echo "Missing $PYTHON_REPO/.venv; see docs/integrated-stack.md" >&2; exit 1; }
  # One random local secret shared by both services; never printed.
  [ -s "$RUN/discovery.key" ] || openssl rand -hex 32 > "$RUN/discovery.key"
  (
    cd "$PYTHON_REPO"
    export IAM_DISCOVERY_API_KEY="$(cat "$RUN/discovery.key")"
    export IAM_API_KEY="${IAM_API_KEY:-$IAM_DISCOVERY_API_KEY}"
    export REST_MODELS_URL="${REST_MODELS_URL:-https://cms.iamparis.eu/items/models}"
    export REST_API_FULL="${REST_API_FULL:-https://api.iamparis.eu/results}"
    export LOCAL_LLM_MODEL="${LOCAL_LLM_MODEL:-qwen3:0.6b-q4_K_M}" LOCAL_LLM_REASONING_EFFORT=none
    export IAM_EMBEDDING_MODEL="${IAM_EMBEDDING_MODEL:-nomic-embed-text}"
    # Every user reaches the service from one address, and each answer takes two calls.
    export IAM_RATE_LIMIT_PER_MINUTE="${IAM_RATE_LIMIT_PER_MINUTE:-1200}"
    # Keep the tracked evaluation log untouched.
    export IAM_EVAL_FEEDBACK_ENABLED=0
    exec nohup .venv/bin/uvicorn fastapi_app:app --host 127.0.0.1 --port "$PYTHON_PORT"
  ) > "$RUN/python.log" 2>&1 < /dev/null &
  echo $! > "$RUN/python.pid"
  wait_for python 900 python_ready
}
start_web() {
  if running web; then echo "web: already running"; return; fi
  require_free "$PORT"
  (cd "$ROOT" && pnpm build > "$RUN/build.log" 2>&1) || { echo "Build failed; see $RUN/build.log" >&2; exit 1; }
  (
    cd "$ROOT/apps/server"
    export PORT IAM_HYBRID_DISCOVERY_ENABLED="${IAM_HYBRID_DISCOVERY_ENABLED:-1}" IAM_HYBRID_DISCOVERY_MODE=active
    export IAM_DISCOVERY_NATURAL_ENABLED=1 IAM_DISCOVERY_BASE_URL="http://127.0.0.1:$PYTHON_PORT"
    export IAM_DISCOVERY_API_KEY="$(cat "$RUN/discovery.key")"
    exec nohup node --env-file-if-exists=../../.env --import tsx src/index.ts
  ) > "$RUN/web.log" 2>&1 < /dev/null &
  echo $! > "$RUN/web.pid"
  wait_for web 30 web_ready
}
stop() {
  if running "$1"; then
    local pid i
    pid="$(cat "$RUN/$1.pid")"
    kill "$pid"
    for ((i = 0; i < 15; i++)); do kill -0 "$pid" 2>/dev/null || break; sleep 1; done
    if kill -0 "$pid" 2>/dev/null; then echo "$1 (pid $pid) is still stopping" >&2; return 1; fi
    echo "$1: stopped"
  else
    echo "$1: not running"
  fi
  rm -f "$RUN/$1.pid"
}
case "${1:-}" in
  start) start_python; start_web; echo "Open http://127.0.0.1:$PORT" ;;
  stop) stop web; stop python ;;
  start-python) start_python ;;
  stop-python) stop python ;;
  status)
    for name in python web; do running "$name" && echo "$name: running" || echo "$name: not running"; done
    web_ready 2>/dev/null && echo || true ;;
  *) sed -n '2,3p' "$0"; exit 2 ;;
esac
