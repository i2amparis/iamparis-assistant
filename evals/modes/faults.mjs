// Ask a sample of the dev questions while the model or the results API misbehaves.
//   node evals/modes/faults.mjs SNAPSHOT model|results [MODE,MODE...] [NAME-PREFIX]
// Every reply is saved in results/fault-KIND-MODE.json/.md (written by evals/run.mjs), one line per mode in results/faults-KIND.md.
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { fake, here, median, run, serve, sleep } from "./lib.mjs";
const [root, kind, only, tag = ""] = process.argv.slice(2);
const modes = only?.split(",") ?? {
  model: ["real", "hang", "stall", "crawl", "cut", "http500", "errorline", "html", "empty", "noise", "flood", "wrongline", "invents", "dies:12"],
  results: ["ok", "slow:1000", "slow:4000", "hang", "stall", "http500", "html", "cut", "empty", "flaky:30", "after:40", "rows:http500", "rows:hang", "lists:modelName", "lists:scenario", "lists:region"],
}[kind];
const dev = JSON.parse(readFileSync(`${root}/evals/questions/dev.json`, "utf8"));
// The first question of every kind, and five conversations.
const first = new Map(dev.questions.map((q) => [q.id.replace(/-\d+$/, ""), q.id]).reverse());
const ids = [...first.values(), ...dev.conversations.slice(0, 5).map((c) => c.id)];
const cache = `${root}/evals/.cache/live`;
const claims = /no published results|is not published|are not published|not published here|No study here publishes|has no results for this|publishes no/i;
const rows = [];
async function one(mode, slot) {
  const base = (kind === "model" ? 8710 : 8720) + slot * 3;
  const [a, b, c] = [base, base + 1, base + 2];
  const log = here(`./results/${tag}log-${kind}-${mode.replace(":", "")}.jsonl`);
  writeFileSync(log, "");
  const results = await fake("results", a, kind === "results" ? mode : "ok", cache, ...(kind === "results" ? [log] : []));
  const model = kind === "model" ? await fake("ollama", b, mode, log) : undefined;
  const server = await serve(root, c, { IAM_RESULTS_URL: `http://127.0.0.1:${a}`, IAM_MODELS_URL: `http://127.0.0.1:${a}/items/models`, ...(model && { OLLAMA_BASE_URL: `http://127.0.0.1:${b}` }) });
  if (["real", "ok", "dies:12"].includes(mode)) await sleep(4000);
  const name = `${tag}fault-${kind}-${mode.replace(":", "")}`;
  const asked = run(process.execPath, ["evals/run.mjs", "--api", server.api, "--only", ids.join(","), "--jobs", /hang|stall|crawl/.test(mode) ? "7" : "3", "--name", name], { cwd: root });
  await new Promise((r) => asked.on("exit", r));
  for (const p of [server.child, results, model]) p?.kill();
  if (!existsSync(`${root}/evals/results/${name}.json`)) return console.log(`${mode}: no result`);
  for (const e of ["json", "md"]) copyFileSync(`${root}/evals/results/${name}.${e}`, here(`./results/${name}.${e}`));
  const turns = JSON.parse(readFileSync(here(`./results/${name}.json`), "utf8")).cases.flatMap((x) => x.turns);
  const ms = turns.filter((t) => t.ms).map((t) => t.ms);
  const words = (t) => `${t.reply?.headline} ${t.reply?.text}`;
  const row = [
    mode,
    `${turns.filter((t) => !t.problems.length).length}/${turns.length}`,
    turns.filter((t) => t.error).length,
    turns.filter((t) => t.reply?.kind === "error").length,
    turns.filter((t) => t.reply && claims.test(words(t))).length,
    turns.filter((t) => t.reply && (!t.reply.headline || (t.reply.followups ?? []).length < 2)).length,
    (median(ms) / 1000).toFixed(1),
    (Math.max(...ms) / 1000).toFixed(1),
  ];
  rows.push(row);
  console.log(row.join(" | "));
}
const queue = [...modes];
await Promise.all([0, 1, 2].map(async (slot) => { while (queue.length) await one(queue.shift(), slot); }));
rows.sort((x, y) => modes.indexOf(x[0]) - modes.indexOf(y[0]));
if (!only || tag)
  writeFileSync(here(`./results/${tag}faults-${kind}.md`), `# Sample of ${ids.length} dev cases with a faulty ${kind === "model" ? "model" : "results API"}

| fault | does what was asked | no reply | says there was an error | says "not published" | no next step | median s | slowest s |
| --- | --- | --- | --- | --- | --- | --- | --- |
${rows.map((r) => `| ${r.join(" | ")} |`).join("\n")}
`);
process.exit(0);
