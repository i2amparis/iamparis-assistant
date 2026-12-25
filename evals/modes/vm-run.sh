#!/usr/bin/env bash
# Runs on the VM, inside the bench copy: the assistant at low priority on 127.0.0.1:8789, a sample of dev questions one at a time.
# Only this script's own server is started and stopped. Ollama is the machine's own, used as it is.
cd "$(dirname "$0")/../.." || exit 1
export HOME=$PWD/.home PORT=8789 DATABASE_PATH=$PWD/.bench.db IAM_CLASSIFIER_PROVIDER=ollama OLLAMA_MODEL=qwen3:4b
out=evals/modes/results; mkdir -p $out evals/results
{ date -u; uname -r; lscpu | grep -E '^(CPU\(s\)|Model name|Thread|Socket|L3)'; free -h | head -2; node --version; ollama --version; ollama ps; uptime; cat COMMIT; } > $out/vm-environment.txt
(cd apps/server && exec nice -n 15 node --import tsx src/index.ts) > .server.log 2>&1 & server=$!
trap 'kill $server' EXIT
until curl -s -o /dev/null http://127.0.0.1:8789/; do sleep 0.5; done
date +%s.%N > .t0
# The two fixed prompts are read first, as at every start of the server.
until node -e 'fetch("http://127.0.0.1:11434/api/ps")' && [ "$(ps -o etimes= -p $server)" -gt 60 ]; do sleep 2; done
only=$(node -e 'const d=require("./evals/questions/dev.json");const f=new Map(d.questions.map(q=>[q.id.replace(/-\d+$/,""),q.id]).reverse());console.log([...f.values(),d.conversations[0].id].join(","))')
nice -n 15 node evals/run.mjs --api http://127.0.0.1:8789/api --only "$only" --jobs 1 --name vm > .run.log 2>&1
cp evals/results/vm.json evals/results/vm.md $out/
uptime >> $out/vm-environment.txt
echo finished
