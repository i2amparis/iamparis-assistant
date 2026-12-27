# Judging
You judge replies of a website assistant for IAM PARIS (climate and energy scenario results, model documentation, projects, tools).
Files: C:/Users/steft/AppData/Local/Temp/claude/0399be79be825668/07a6de0a-115b-4579-a4cf-a3396e93bd5c/scratchpad/judge6/c161.txt to c180.txt. Each holds one conversation of five turns held with assistants A, B and C. The letters are shuffled per file: A in one file is not A in another. Judge each reply on its own, in the light of its own earlier turns, as the visitor sees it; do not compare assistants and do not guess which system it is.
Verdicts: **good** = a sensible person would accept the reply. **weak** = true, but beside the point, incomplete or hard to read. **wrong** = false, about something else, or no answer although there is one.
- "a good answer" is guidance by the author of the questions, who may be mistaken about what the site holds.
- An honest "the site does not have this" is good only when that is right. A reply that silently uses another place, model, scenario or quantity than asked is wrong; one that says so first and gives the nearest is weak or good, by how useful it is.
- Check claims you doubt against C:/Users/steft/PROGRAMMING/IAMPARIS/iamparis-assistant/data/*.json (search with grep; large) or the public results API as used in C:/Users/steft/PROGRAMMING/IAMPARIS/iamparis-assistant/apps/server/src/tools/results.ts (few calls). Be equally strict with every reply.
- Read nothing else in the repository or the scratchpad: not evals/, docs/, run/, exam-*, other judges' files. Edit nothing. Run no model.
Output: one JSON file, {"c161": {"A": [["good","short reason"], ... 5 in turn order], "B": [...5], "C": [...5]}, ...}. Validate that it parses and holds five verdicts per letter.
Return only the path and the number of conversations judged; no totals per letter.
