/** Counts judged-<half>.txt, written blind, under the real names: node evals/reading/score.mts final */
import { readFileSync } from "node:fs";
const half = process.argv[2] ?? "final";
const key = JSON.parse(readFileSync(new URL(`../results/reading-${half}-key.json`, import.meta.url), "utf8")) as Record<string, string>;
const rows = JSON.parse(readFileSync(new URL(`../results/reading-${half}.json`, import.meta.url), "utf8")) as Record<"read" | "write", { ms: number }>[];
const marks: Record<string, Record<string, number>> = { read: {}, write: {} };
const list: string[] = [];
for (const line of readFileSync(new URL(`./judged-${half}.txt`, import.meta.url), "utf8").trim().split(/\r?\n/).slice(1)) {
  const [id, a, b, x, y] = line.split(" ");
  const [first, second] = key[id].split(",");
  for (const [side, mark, claims] of [[first, a, x], [second, b, y]]) {
    marks[side][mark] = (marks[side][mark] ?? 0) + 1;
    marks[side].unsupported = (marks[side].unsupported ?? 0) + Number(claims);
  }
  list.push(`${id} read ${first === "read" ? a : b} write ${first === "read" ? b : a}`);
}
for (const side of ["read", "write"] as const) {
  const ms = rows.map((r) => r[side].ms).sort((p, q) => p - q);
  console.log(side, JSON.stringify(marks[side]), "median ms", ms[Math.floor(ms.length / 2)]);
}
console.log(list.filter((l) => /read [xmw]/.test(l)).join("\n"));
