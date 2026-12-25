"""Print what went wrong in a saved walk, one line each.  python evals/pathfails.py paths-a [max per kind]"""
import collections, json, re, sys

sys.stdout.reconfigure(encoding="utf8")
seen = collections.Counter()
for name in sys.argv[1].split(","):
    for step in json.load(open(f"evals/results/{name}.json", encoding="utf8")):
        for p in step["problems"]:
            kind = (step.get("area"), re.sub(r":.*| /.*", "", p))
            seen[kind] += 1
            if seen[kind] <= int(sys.argv[2] if len(sys.argv) > 2 else 6):
                print(f"{kind[0]} d{step.get('depth')} | {step.get('text')} | {p[:90]} | {(step.get('headline') or '')[:110]} | {','.join(step.get('paths', [])[:2])[:90]}")
print(dict(("/".join(map(str, k)), n) for k, n in seen.most_common()))
