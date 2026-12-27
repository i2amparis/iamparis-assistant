// node evals/blind/score.mjs <key file> <judge file> ... ; judge files: { "c161": { "A": [["good","why"], ...5], "B": ... } }
import fs from "node:fs";
const [, , keyf, ...js] = process.argv;
const key = JSON.parse(fs.readFileSync(keyf)), J = js.map((f) => JSON.parse(fs.readFileSync(f)));
const table = {}, rows = [];
let agree = 0;
for (const id in key) for (const L in key[id]) for (let i = 0; i < J[0][id][L].length; i++) {
  const v = J.map((j) => j[id][L][i]);
  v.forEach((x, k) => ((table[`${key[id][L]} judge${k + 1}`] ??= { good: 0, weak: 0, wrong: 0 })[x[0]]++));
  if (v.every((x) => x[0] === v[0][0])) agree++;
  rows.push({ id, turn: i, arm: key[id][L], good: v.filter((x) => x[0] === "good").length / v.length, wrong: v.filter((x) => x[0] === "wrong").length / v.length, v });
}
console.table(table);
console.log("judges agree on", agree, "of", rows.length);
const arms = [...new Set(rows.map((r) => r.arm))];
for (const a of arms) for (const b of arms) if (a < b) for (const what of ["good", "wrong"]) {
  const per = Object.keys(key).map((id) => { const s = (arm) => rows.filter((r) => r.id === id && r.arm === arm).reduce((t, r) => t + r[what], 0); return s(b) - s(a); });
  const boot = Array.from({ length: 20000 }, () => per.reduce((t) => t + per[(Math.random() * per.length) | 0], 0)).sort((x, y) => x - y);
  console.log(`${what}: ${b} minus ${a} = ${per.reduce((x, y) => x + y)} (95% by conversation ${boot[500]} to ${boot[19500]})`);
}
if (process.env.DETAIL) for (const r of rows.filter((r) => r.arm === process.env.DETAIL && r.good < 1)) console.log(`${r.id}.${r.turn + 1} ${r.v.map((x) => x.join(": ")).join(" || ")}`);
