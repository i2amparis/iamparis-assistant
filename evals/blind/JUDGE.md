# Judging
You judge replies of a website assistant for IAM PARIS (climate and energy scenario results, model documentation, projects, tools).
Each file holds one conversation held twice, with assistant A and assistant B. The letters are shuffled per file: A in one file is not A in another. Judge each reply on its own, in the light of its own earlier turns, as the visitor sees it; do not compare A with B, and do not guess which system it is.
Verdicts (the project's own words): **good** = a sensible person would accept the reply. **weak** = true, but beside the point, incomplete or hard to read. **wrong** = false, about something else, or no answer although there is one.
- "a good answer" is guidance by the author of the questions, who may be mistaken about what the site holds.
- An honest "the site does not have this" is good only when that is right; check the site's data when in doubt: C:/Users/steft/PROGRAMMING/IAMPARIS/iamparis-assistant/data/*.json (search it with grep; it is large).
- Check claims and citations you doubt against that data. Be equally strict with every reply.
- Do not read anything else in the repository, in particular not evals/, docs/, apps/ or git history, and nothing else in the scratchpad.
