#!/usr/bin/env bash
# Run the integrated assistant locally: Python Discovery service, then the assistant and its UI.
# Usage: IAM_PYTHON_REPO=/path/to/iam-data-chatbot scripts/local-stack.sh start | stop | status | config | start-python | stop-python
#
# Configuration (environment; see docs/integrated-stack.md):
#   IAM_PYTHON_REPO   Python repository to run (required; no default is assumed).
#   IAM_PYTHON_BIN    Python interpreter with uvicorn (default: $IAM_PYTHON_REPO/.venv/bin/python).
#   IAM_PYTHON_PORT   Python service port (default 8001; an occupied port is never taken over).
#   PORT              Assistant port (default 8788).
#   DATABASE_PATH     Assistant conversation database (default: .run/conversations.db, isolated).
# The Results API, models URL and local LLM come from the Python repository's own .env; they are
# passed through only when set in this shell, so the existing results cache is reused.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
RUN="$ROOT/.run"
PYTHON_REPO="${IAM_PYTHON_REPO:-}"
PYTHON_PORT="${IAM_PYTHON_PORT:-8001}"
PORT="${PORT:-8788}"
umask 077
mkdir -p "$RUN"
DATABASE_PATH="${DATABASE_PATH:-$RUN/conversations.db}"

python_bin() { echo "${IAM_PYTHON_BIN:-${PYTHON_REPO:+$PYTHON_REPO/.venv/bin/python}}"; }
need_python_repo() {
  [ -n "$PYTHON_REPO" ] || { echo "Set IAM_PYTHON_REPO to the Python repository to run." >&2; exit 2; }
  [ -f "$PYTHON_REPO/fastapi_app.py" ] || { echo "IAM_PYTHON_REPO has no fastapi_app.py: $PYTHON_REPO" >&2; exit 2; }
  [ -n "$(python_bin)" ] && "$(python_bin)" -c "import uvicorn" 2>/dev/null ||
    { echo "No Python with uvicorn at $(python_bin); set IAM_PYTHON_BIN." >&2; exit 2; }
}
# A pid file is trusted only if it still names the process this script started.
running() {
  local pid
  [ -f "$RUN/$1.pid" ] || return 1
  pid="$(cat "$RUN/$1.pid")"
  kill -0 "$pid" 2>/dev/null || return 1
  case "$1" in
    python) ps -p "$pid" -o command= | grep -q "uvicorn fastapi_app:app" ;;
    web) ps -p "$pid" -o command= | grep -q "src/index.ts" ;;
  esac
}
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
# Names and locations only: no key, URL credential or .env value is printed.
show_config() {
  echo "Python repository: ${PYTHON_REPO:-<not set>}"
  echo "Python interpreter: $(python_bin || true)"
  echo "Python port: $PYTHON_PORT    assistant port: $PORT"
  echo "Conversation database: $DATABASE_PATH"
  local name
  for name in REST_API_FULL REST_MODELS_URL LOCAL_LLM_MODEL; do
    if [ -n "${!name:-}" ]; then echo "$name: set in this shell (overrides the Python .env)"
    else echo "$name: from the Python .env"; fi
  done
  echo "Run files: $RUN"
}

start_python() {
  if running python; then echo "python: already running"; return; fi
  need_python_repo
  require_free "$PYTHON_PORT"
  # One random local secret shared by both services; never printed.
  [ -s "$RUN/discovery.key" ] || openssl rand -hex 32 > "$RUN/discovery.key"
  local bin
  bin="$(python_bin)"
  (
    cd "$PYTHON_REPO"
    export IAM_DISCOVERY_API_KEY="$(cat "$RUN/discovery.key")"
    export IAM_API_KEY="${IAM_API_KEY:-$IAM_DISCOVERY_API_KEY}"
    # Results API, models URL and LLM: not set here, so the repository's .env decides and the
    # results cache keyed by those URLs is reused instead of downloading a new one.
    # Every user reaches the service from one address, and each answer takes two calls.
    export IAM_RATE_LIMIT_PER_MINUTE="${IAM_RATE_LIMIT_PER_MINUTE:-1200}"
    # Keep the tracked evaluation log and monitoring counters untouched.
    export IAM_EVAL_FEEDBACK_ENABLED=0 IAM_EVAL_FEEDBACK_LOG="$RUN/eval_feedback.jsonl"
    export IAM_MONITORING_STATE="$RUN/monitoring.json"
    exec nohup "$bin" -m uvicorn fastapi_app:app --host 127.0.0.1 --port "$PYTHON_PORT"
  ) > "$RUN/python.log" 2>&1 < /dev/null &
  echo $! > "$RUN/python.pid"
  wait_for python 900 python_ready
}
start_web() {
  if running web; then echo "web: already running"; return; fi
  require_free "$PORT"
  (cd "$ROOT" && pnpm build > "$RUN/build.log" 2>&1) || { echo "Build failed; see $RUN/build.log" >&2; exit 1; }
  mkdir -p "$(dirname "$DATABASE_PATH")"
  (
    cd "$ROOT/apps/server"
    export PORT DATABASE_PATH IAM_HYBRID_DISCOVERY_ENABLED="${IAM_HYBRID_DISCOVERY_ENABLED:-1}" IAM_HYBRID_DISCOVERY_MODE=active
    export IAM_DISCOVERY_NATURAL_ENABLED=1 IAM_DISCOVERY_BASE_URL="http://127.0.0.1:$PYTHON_PORT"
    export IAM_DISCOVERY_API_KEY="$(cat "$RUN/discovery.key")"
    exec nohup node --env-file-if-exists=../../.env --import tsx src/index.ts
  ) > "$RUN/web.log" 2>&1 < /dev/null &
  echo $! > "$RUN/web.pid"
  wait_for web 30 web_ready
}
# Stops only a process this script started (its pid file and command line); never anything else.
stop() {
  if running "$1"; then
    local pid i
    pid="$(cat "$RUN/$1.pid")"
    kill "$pid"
    for ((i = 0; i < 15; i++)); do kill -0 "$pid" 2>/dev/null || break; sleep 1; done
    if kill -0 "$pid" 2>/dev/null; then echo "$1 (pid $pid) is still stopping" >&2; return 1; fi
    echo "$1: stopped"
  else
    echo "$1: not running (from this script)"
  fi
  rm -f "$RUN/$1.pid"
}
case "${1:-}" in
  start) show_config; start_python; start_web; echo "Open http://127.0.0.1:$PORT" ;;
  stop) stop web; stop python ;;
  start-python) show_config; start_python ;;
  stop-python) stop python ;;
  config) show_config ;;
  status)
    show_config
    for name in python web; do running "$name" && echo "$name: running" || echo "$name: not running"; done
    python_ready 2>/dev/null && echo "python: ready on $PYTHON_PORT" || true
    web_ready >/dev/null 2>&1 && echo "web: ready on $PORT" || true ;;
  *) sed -n '2,3p' "$0"; exit 2 ;;
esac
