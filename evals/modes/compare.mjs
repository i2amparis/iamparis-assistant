// Two runs of evals/run.mjs side by side: totals, and the turns only the second one gets right.
//   node evals/modes/compare.mjs DIR nomodel model     (DIR holds NAME-1.json, NAME-2.json ...)
import { readFileSync, readdirSync } from "node:fs";
const [dir, a, b] = process.argv.slice(2);
const read = (name) =>
  readdirSync(dir)
    .filter((f) => new RegExp(`^${name}(-\\d)?\\.json$`).test(f))
    .flatMap((f) => JSON.parse(readFileSync(`${dir}/${f}`, "utf8")).cases);
const [one, two] = [read(a), read(b)];
for (const [name, cases] of [[a, one], [b, two]]) {
  const turns = cases.flatMap((c) => c.turns);
  const ms = turns.filter((t) => t.ms).map((t) => t.ms).sort((x, y) => x - y);
  const ok = turns.filter((t) => !t.problems.length).length;
  console.log(`${name}: ${ok}/${turns.length} (${Math.round((100 * ok) / turns.length)}%) do what was asked; median ${ms[ms.length >> 1]} ms, 90% within ${ms[Math.floor(ms.length * 0.9)]} ms, slowest ${ms.at(-1)} ms`);
}
const other = new Map(two.map((c) => [c.id, c]));
for (const c of one)
  c.turns.forEach((t, i) => {
    const o = other.get(c.id)?.turns[i];
    if (!o || !t.problems.length || o.problems.length) return;
    console.log(`\n${c.id} turn ${i + 1}: ${t.text}\n  ${t.problems.map((p) => `${p.id}: ${p.detail}`).join("; ").slice(0, 200)}\n  ${a}: ${t.reply?.headline ?? t.error}\n  ${b}: ${o.reply.headline}`);
  });
