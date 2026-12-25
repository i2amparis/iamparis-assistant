"""Print each turn and the headline it got.  python evals/conversations/brief.py c01 c30 [first|now]"""
import json, sys, glob
sys.stdout.reconfigure(encoding="utf8")
a, b = sys.argv[1], sys.argv[2]
judged = {}
try:
    j = json.load(open("evals/conversations/judgements.json", encoding="utf8"))
    judged = j
except Exception: pass
for f in sorted(glob.glob("evals/conversations/transcripts/*.txt")):
    n = f.replace("\\", "/").split("/")[-1][:3]
    if not a <= n <= b: continue
    out = []
    for line in open(f, encoding="utf8"):
        line = line.rstrip()
        if (line and not line.startswith("  ")) or not out: out.append(line[:int(sys.argv[3]) if len(sys.argv) > 3 else 230])
    print("\n".join(out), "\n")
