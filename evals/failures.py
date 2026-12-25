"""Print the failed turns of a saved evaluation run, briefly.  python evals/failures.py v2-dev-1 [rule]"""
import json, sys

sys.stdout.reconfigure(encoding="utf8")
run = json.load(open(f"evals/results/{sys.argv[1]}.json", encoding="utf8"))
want = sys.argv[2] if len(sys.argv) > 2 else None
for case in run["cases"]:
    for n, turn in enumerate(case["turns"], 1):
        bad = [f for key in ("problems", "general") for f in (turn.get(key) or [])]
        if not bad or (want and want not in json.dumps(bad)):
            continue
        reply = turn.get("reply") or {}
        print(f"\n[{case['id']} {n}/{len(case['turns'])}] {turn['text']}")
        for f in bad:
            print("   !", json.dumps(f, ensure_ascii=False)[:220])
        print("   =", reply.get("kind"), "|", reply.get("headline"), "|", (reply.get("text") or "")[:260].replace("\n", " "))
