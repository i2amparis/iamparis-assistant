#!/usr/bin/env bash
# Start the assistant from this checkout, run the evaluation in two halves side by side, stop it.
#   evals/try.sh NAME [dev|heldout]      with IAM_CLASSIFIER_PROVIDER=manual: without the model
cd "$(dirname "$0")/.." || exit 1
mkdir -p evals/.cache
name=$1; set=${2:-dev}; port=${PORT:-8797}
export PORT=$port IAM_CLASSIFIER_PROVIDER=${IAM_CLASSIFIER_PROVIDER:-ollama} OLLAMA_MODEL=qwen3:4b ASSISTANT_DEBUG=1 ASSISTANT_TURNS_PER_SESSION=8
export DATABASE_PATH="$(mktemp -d)/try.db"; command -v cygpath >/dev/null && DATABASE_PATH=$(cygpath -m "$DATABASE_PATH")
(cd apps/server && exec node --import tsx src/index.ts) > evals/.cache/server-$port.log 2>&1 & server=$!
trap 'kill $server' EXIT
until curl -s -o /dev/null "http://127.0.0.1:$port/"; do sleep 0.5; done
api=http://127.0.0.1:$port/api
goals=$(node -e 'const f=require("./evals/questions/'$set'.json");const p=[...new Set(f.questions.map(q=>q.id.replace(/-\d+$/,"")))];const h=Math.ceil(p.length/2);console.log(p.slice(0,h).join(","));console.log(p.slice(h).join(","));console.log([...new Set(f.conversations.map(c=>c.id))].join(","))')
n=1
while read -r only; do
  node evals/run.mjs --api "$api" --set "$set" --only "$only" --jobs $((n == 2 ? 2 : 3)) --name "$name-$n" > /dev/null 2>&1 & jobs[$n]=$!
  n=$((n + 1))
done <<< "$goals"
wait "${jobs[@]}"
grep -hE "Turns that do|keep every|Conversations where|Time per|^Not what|^Rules broken" evals/results/"$name"-[123].md
