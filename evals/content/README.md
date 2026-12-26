# What the assistant says about studies, models, tools and the platform

`questions.txt` holds 212 conversations: 5 per study (28), 3 turns per model (25), 2 turns per tool (15) and 60 about the platform. `run.mjs` asks them and saves the raw replies in `results/`. A person or a model then reads every reply against the passages in `data/knowledge.json`; the verdicts, with a reason for each one that is not good, are in `verdicts.md`.

    PORT=8784 bash evals/with.sh node evals/content/run.mjs --name after --jobs 3
    PORT=8784 bash evals/with.sh node evals/content/run.mjs --name fresh3 --questions fresh3.txt

- `results/before.*`: before any change. `results/after.*` (studies, models, tools) and `results/after-platform.*` (platform; its other replies are older): after the changes to `data/faq.json` and the search. Other people changed other parts of the assistant between the two, so the difference is not the work on these two files alone.
- `results/after2.*`: studies, models and tools once more, after tools, models and studies under discussion were recognised by rules (`brain/subject.ts`).
- `questions.txt` was read while fixing, so its "after" count is flattering. `fresh.txt` and `fresh2.txt` were new when first run and then used for fixes. `fresh3.txt` and `fresh4.txt` are the honest ones: judged on their first run only. `fresh4.txt` was written before the code it tests was opened.
- `fresh5.txt`: 40 more new questions, run once after sentences were picked instead of written (`pick.md` has that comparison, `results/pick-ab.json` every pair).
- `results/fresh5-again.*`: the same questions after the choice between numbers and text (`sides.md`), so no longer unseen.
- `fresh6.txt`: 30 more new questions, run and judged once after that change.
- `unrelated.txt`: questions a ready answer must not take over, such as "How much garbage does the EU burn?".
- `search.ts` shows what the search finds for a question, without a model.

Good: true, answers the question, leads to the right page. Weak: true but beside the point, incomplete or hard to read. Wrong: false, about something else, or no answer although the site has one.
