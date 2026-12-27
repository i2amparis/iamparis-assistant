/**
 * Do number questions get the right variable, place, years and sum? `numbers` (agent/numbers.ts)
 * beside today's route (`answerTurn` on the question asked on its own, which ends in `findData`).
 * Needs Ollama with qwen3:4b and embeddinggemma, and the results service.
 *
 *   node evals/numbers/run.mts --half tuning [--only numbers|today] [--id a,b] [--name x]
 *
 * The figures in the wording are checked against a second calculation in this file, from rows read
 * from the service without the assistant's code. Writes evals/results/numbers-<name or half>.json.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
process.env.ASSISTANT_RETRIEVAL ??= "hybrid";
process.env.IAM_CLASSIFIER_PROVIDER ??= "ollama";
process.env.OLLAMA_MODEL ??= "qwen3:4b";
const { numbers, warmNumbers } = await import("../../apps/server/src/brain/agent/numbers.ts");
const { answerTurn } = await import("../../apps/server/src/brain/answer.ts");
const { complete, completeJson } = await import("../../apps/server/src/brain/llm.ts");
const { regionLabel, variableName } = await import("../../apps/server/src/brain/names.ts");
const { liveResults } = await import("../../apps/server/src/tools/results.ts");

type Case = { id: string; half: string; q: string; op: string; variables: string[][]; places: string[]; years: number[]; scenario?: string[]; over?: string; dir?: string; unit?: string; focus?: object };
type Reply = { headline?: string; text?: string; filters?: Record<string, string[]>; years?: string[]; plan?: { rows: Row[]; filters: Record<string, string[]> } };
type Row = { variable: string; region: string; modelName: string; scenario: string; unit: string; years: Record<string, number | null> };
const { values } = parseArgs({ options: { half: { type: "string", default: "tuning" }, only: { type: "string" }, id: { type: "string" }, name: { type: "string" } } });
const { cases } = JSON.parse(readFileSync(new URL("./cases.json", import.meta.url), "utf8")) as { cases: Case[] };
const api = liveResults();

const fits = (wanted: string, got: string) => { const re = /^\/(.*)\/(i?)$/.exec(wanted); return re ? new RegExp(re[1], "i").test(got) : wanted === got; };
const middle = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
const place = (r: string) => { const name = regionLabel(r).replace(/^the /i, ""); return /^(EU|Europe)/i.test(name) ? "EU" : /^world$/i.test(name) ? "World" : name; };
const figures = (text: string) => [...text.replace(/−/g, "-").matchAll(/-?\d[\d,]*(?:\.\d+)?/g)].map((m) => Number(m[0].replace(/,/g, "")));
/** The rows a reply says it used, read again straight from the service. */
async function raw(f: Record<string, string[]>): Promise<Row[]> {
  const response = await fetch("https://api.iamparis.eu/results/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ workspace_code: f.workspace_code, variable: f.variable, region: f.region, scenario: f.scenario, modelName: f.modelName }), signal: AbortSignal.timeout(60_000) });
  return ((await response.json()) as { data?: Row[] }).data ?? [];
}
const up = /\b(ris\w*|grow\w*|increas\w*|more|doubl\w*|tripl\w*|fold|expand\w*|higher|up)\b/i, down = /\b(fall\w*|drop\w*|declin\w*|shrink\w*|decreas\w*|less|cut\w*|lower|down|disappear\w*|halv\w*|zero|nothing)\b/i;
/** What is wrong with the sums in the wording; undefined when they hold. */
async function sums(c: Case, r: Reply): Promise<string | undefined> {
  if (!["value", "change", "share", "rank", "trend"].includes(c.op) || !r.filters) return undefined;
  let rows = (await raw(r.filters)).map((x) => ({ ...x, unit: x.unit.replace(/\s+/g, "").replace(/\/(y|year)$/, "/yr") }));
  const units = Object.entries(Object.groupBy(rows, (x) => x.unit)).sort((a, b) => b[1]!.length - a[1]!.length);
  if (c.op !== "share") rows = units[0]?.[1] ?? [];
  if (!rows.length) return "no rows to check with";
  const said = `${r.headline} ${r.text}`;
  const years = [...new Set(rows.flatMap((x) => Object.keys(x.years).filter((y) => typeof x.years[y] === "number")))].sort();
  const near = (y: number) => years.reduce((a, b) => (Math.abs(Number(b) - y) < Math.abs(Number(a) - y) ? b : a));
  const end = near(c.years.at(-1) ?? 2050);
  const start = near(c.years.length > 1 ? c.years[0] : 2020);
  const at = (x: Row, y: string) => x.years[y] as number;
  const groups = (key: (x: Row) => string, list = rows) => Object.entries(Object.groupBy(list, key)) as [string, Row[]][];
  if (c.op === "share") {
    const byPlace = c.variables.length === 1;
    const isWhole = (x: Row) => (byPlace ? place(x.region) === c.places[0] : c.variables[1].some((v) => fits(v, x.variable)));
    const got = figures((r.headline ?? "").replace(/\b20\d\d\b/g, " "));
    const ok = groups((x) => x.scenario).some(([, list]) => {
      const ratios = list.filter((x) => !isWhole(x)).flatMap((x) => { const w = list.find((y) => isWhole(y) && y.modelName === x.modelName); return w && typeof at(x, end) === "number" && at(w, end) ? [(at(x, end) / at(w, end)) * 100] : []; });
      return ratios.length > 0 && (got.some((n) => Math.abs(n - middle(ratios)) <= Math.max(1, middle(ratios) * 0.03)) || (middle(ratios) < 1 && /under 1%|less than 1%/.test(said)));
    });
    return ok ? undefined : "share does not match the rows";
  }
  if (c.op === "rank") {
    const over = (c.over ?? "region") as "region" | "modelName" | "variable";
    const lead = r.filters.scenario[0];
    const ranked = groups((x) => (over === "region" ? place(x.region) : x[over]), rows.filter((x) => x.scenario === lead && typeof at(x, end) === "number")).map(([k, l]) => ({ k, v: middle(l.map((x) => at(x, end))) })).sort((a, b) => (c.dir === "min" ? a.v - b.v : b.v - a.v));
    const names = ranked.slice(0, 1).map(({ k }) => (over === "variable" ? k.split("|").at(-1)! : over === "modelName" ? k.split(/[\s_-]/)[0] : k));
    return names.some((n) => (r.headline ?? "").toLowerCase().includes(n.toLowerCase()) || (over === "variable" && (r.headline ?? "").toLowerCase().includes(variableName(ranked[0].k).toLowerCase()))) ? undefined : `expected ${names[0]} first`;
  }
  const lines = groups((x) => [x.scenario, place(x.region), x.variable].join("\n"));
  if (c.op === "value") {
    const got = figures(said);
    const scales = [1, 1e-3, 1e-6, 1e3, 1e6, 277.778, 0.277778];
    const ok = lines.some(([, l]) => { const v = l.flatMap((x) => at(x, end) ?? []); const both = v.length === 2 && [Math.min(...v), Math.max(...v)].every((e) => got.some((n) => scales.some((s) => Math.abs(n - e * s) <= Math.abs(e * s) * 0.05))); return v.length > 0 && (both || got.some((n) => scales.some((s) => Math.abs(n - middle(v) * s) <= Math.abs(middle(v) * s) * 0.05 + 1e-9)) || (Math.abs(middle(v)) < 1e-3 && /zero|nothing|\b0\b/.test(said))); });
    return ok ? undefined : "no stated figure is the median of the rows";
  }
  const changes = lines.flatMap(([, l]) => { const v = l.flatMap((x) => (at(x, start) > 0 && typeof at(x, end) === "number" ? [(at(x, end) / at(x, start) - 1) * 100] : [])); return v.length ? [middle(v)] : []; });
  if (!changes.length) return undefined;
  const headline = r.headline ?? "";
  if (c.op === "trend") return changes.some((x) => (x > 3 ? up : x < -3 ? down : /level|flat|close|same/i).test(said)) || c.years.length > 1 ? undefined : `direction: ${changes.map((x) => Math.round(x))}`;
  return changes.some((x) => (x > 0 ? up : down).test(headline)) && (/\b(half|doubl\w*|tripl\w*|fold|level)\b/.test(headline) || figures(headline).some((n) => changes.some((x) => Math.abs(Math.abs(x) - n) <= 4)) || /from .* to /.test(said)) ? undefined : `change should be about ${changes.map((x) => Math.round(x)).join(" or ")}%`;
}
async function judge(c: Case, r: Reply | undefined, status: string, missing: string[] = []) {
  const wrong: string[] = [];
  const f = r?.filters;
  if (c.op === "none") return f || !(missing.join(" ") || `${r?.headline ?? ""} ${r?.text ?? ""}`).match(/\b(no|not|nothing|none)\b/i) ? { wrong: [`should say it is not published`] } : { wrong };
  if (!f) return { wrong: [`no numbers (${status}: ${missing.join(" ") || r?.headline || ""})`] };
  const shown = f.variable ?? [];
  for (const group of c.variables) if (!shown.some((v) => group.some((w) => fits(w, v)))) wrong.push(`variable ${shown.slice(0, 4).join(", ")}`);
  if (shown.filter((v) => !c.variables.flat().some((w) => fits(w, v))).length > shown.length / 2 && !wrong.length) wrong.push(`mostly other variables: ${shown.slice(0, 4).join(", ")}`);
  const places = (f.region ?? []).map(place);
  const lack = c.op === "rank" && !c.places?.length ? [] : (c.places ?? []).filter((p) => !places.includes(p));
  if (lack.length) wrong.push(`place ${lack.join(", ")} (got ${places.slice(0, 4).join(", ")})`);
  const years = (r.years ?? []).map(Number);
  if ((c.years ?? []).some((y) => !(Math.min(...years) <= y && Math.max(...years) >= y)) && !/results end in|no results (for|after)/i.test(`${r.text} ${missing.join(" ")}`)) wrong.push("years");
  if (c.scenario && !f.scenario.some((s) => c.scenario!.some((w) => fits(w, s)))) wrong.push(`scenario ${f.scenario.join(", ")}`);
  if (c.unit && !`${r.headline} ${r.text}`.includes(c.unit)) wrong.push(`not in ${c.unit}`);
  if (!wrong.length) { const bad = await sums({ ...c, years: c.years ?? [] }, r).catch((e) => `check failed: ${e}`); if (bad) wrong.push(`sum: ${bad}`); }
  return { wrong };
}

await warmNumbers(api);
await completeJson({ system: "Reply in JSON.", messages: [{ role: "user", content: "ok" }], schema: { type: "object" }, maxTokens: 5 }).catch(() => undefined);
const out: Record<string, { wrong: string[]; ms: number; [k: string]: unknown } | Case>[] = [];
for (const c of cases) {
  if (values.id ? !values.id.split(",").includes(c.id) : c.half !== values.half) continue;
  const row: (typeof out)[number] = { case: c };
  if (values.only !== "today") {
    const trace: { reason?: string; choice?: string; options?: { label: string }[] }[] = [];
    const started = performance.now();
    const res = await numbers({ question: c.q, text: c.q, focus: c.focus as never }, { text: c.q, conversation: { id: "x", messages: [], draft: undefined }, api, ask: completeJson, trace, status: () => {}, retrieve: async () => [], native: async () => undefined } as never);
    const ms = Math.round(performance.now() - started);
    const reply = res.reply?.reply as Reply | undefined;
    row.numbers = { ...(await judge(c, reply, res.status, res.missing)), ms, status: res.status, missing: res.missing, headline: reply?.headline, text: reply?.text, filters: reply?.filters, chose: `${trace[0]?.choice} ${trace[0]?.reason}`, among: trace[0]?.options?.map((o) => `${o.label} ${(o as { detail?: string }).detail ?? ""}`) };
  }
  if (values.only !== "numbers") {
    const started = performance.now();
    const reply = await answerTurn({ id: "x", messages: [{ id: "1", role: "user", text: c.q }] } as never, { text: c.q }, { api, write: complete, whole: true }).catch((e) => ({ kind: "error", headline: String(e) })) as Reply;
    row.today = { ms: Math.round(performance.now() - started), ...(await judge(c, reply, "reply")), headline: reply.headline, text: reply.text, filters: reply.filters };
  }
  out.push(row);
  for (const side of ["numbers", "today"]) { const x = row[side] as { wrong: string[]; headline?: string; ms: number; chose?: string; missing?: string[] } | undefined; if (x) console.log(`${x.wrong.length ? "x" : "ok"} ${side.padEnd(7)} ${c.id} ${x.ms}ms ${x.chose ?? ""} | ${x.headline ?? x.missing?.join(" ")}${x.wrong.length ? `\n     ${x.wrong.join("; ")}` : ""}`); }
}
const to = new URL("../results/", import.meta.url);
mkdirSync(to, { recursive: true });
writeFileSync(new URL(`numbers-${values.name ?? values.half}.json`, to), JSON.stringify(out, null, 1));
for (const side of ["numbers", "today"]) {
  const list = out.flatMap((r) => (r[side] ? [r[side] as { wrong: string[]; ms: number }] : []));
  if (!list.length) continue;
  const times = list.map((x) => x.ms).sort((a, b) => a - b);
  const all = list.filter((x) => !x.wrong.length).length;
  const count = (re: RegExp) => list.filter((x) => x.wrong.some((w) => re.test(w))).length;
  console.log(`${side}: right ${all}/${list.length}; variable wrong ${count(/variable/)}, place ${count(/^place/)}, nothing ${count(/^no numbers/)}, sum ${count(/^sum/)}; ms median ${times[times.length >> 1]}, 90% ${times[Math.floor(times.length * 0.9)]}`);
}
