// Several people at once, each asking one question after another without a pause (the worst case).
//   node evals/modes/load.mjs SNAPSHOT [PEOPLE,...]     the same 32 questions are shared out every time
import { readFileSync, writeFileSync } from "node:fs";
import { ask, here, median, open, serve, sleep } from "./lib.mjs";
const [root, people = "1,4,8,12"] = process.argv.slice(2);
const dev = JSON.parse(readFileSync(`${root}/evals/questions/dev.json`, "utf8")).questions;
let seed = 11;
const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const pool = dev.filter((q) => (q.context?.path ?? "/") === "/" && !q.context?.chart).map((q) => [random(), q]).sort((a, b) => a[0] - b[0]).slice(0, 32).map(([, q]) => q);
const all = [];
for (const n of people.split(",").map(Number)) {
  const s = await serve(root, 8748);
  await sleep(8000);
  const queue = [...pool];
  const turns = [];
  await Promise.all(Array.from({ length: n }, async () => {
    const c = await open(s.api);
    for (let q = queue.shift(); q; q = queue.shift()) {
      const r = await ask(c, q.text);
      const first = (...names) => r.events.find((e) => names.includes(e.event))?.ms;
      turns.push({ id: q.id, text: q.text, status: r.status, ms: r.ms, error: r.error, firstSign: first("status", "headline", "done"), firstWords: first("headline", "done"), kind: r.reply?.kind, headline: r.reply?.headline, model: (r.reply?.trace ?? []).some((t) => t.source === "ollama") });
      if (r.status === 429) await sleep(1000);
    }
  }));
  s.stop();
  await sleep(1000);
  const ok = turns.filter((t) => t.status === 200);
  const written = ok.filter((t) => t.model);
  const sec = (v) => (v / 1000).toFixed(1);
  const summary = { people: n, answered: ok.length, refusedAsBusy: turns.filter((t) => t.status === 429).length, words: turns.find((t) => t.status === 429)?.error, medianS: sec(median(ok.map((t) => t.ms))), slowestS: sec(Math.max(...ok.map((t) => t.ms))), medianWithModelS: sec(median(written.map((t) => t.ms))), medianFirstWordsS: sec(median(ok.map((t) => t.firstWords))), slowestFirstWordsS: sec(Math.max(...ok.map((t) => t.firstWords))), slowestFirstSignS: sec(Math.max(...ok.map((t) => t.firstSign))), errors: ok.filter((t) => t.kind === "error" || t.error).length };
  console.log(JSON.stringify(summary));
  all.push({ summary, turns });
}
writeFileSync(here("./results/load.json"), JSON.stringify(all, null, 1));
process.exit(0);
