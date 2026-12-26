// Hold the conversations of conversations.json with a running assistant and save what it says.
//   node evals/conversations/run.mjs --api http://127.0.0.1:8794/api [--set unseen] [--out transcripts-unseen] [--only c01-c20] [--jobs 4]
// Writes transcripts/<id>.json (full replies) and transcripts/<id>.txt (to read).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { record } from "../version.mjs";
const arg = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const api = arg("--api", "http://127.0.0.1:8794/api");
const [from, to = from] = arg("--only", "c00-c999").split("-");
const here = new URL("./", import.meta.url);
const out = `${arg("--out", "transcripts")}/`;
mkdirSync(new URL(out, here), { recursive: true });
const { conversations } = JSON.parse(readFileSync(new URL(`${arg("--set", "conversations")}.json`, here), "utf8"));
const number = (id) => Number(id.slice(1));
const queue = conversations.filter((c) => number(c.id) >= number(from) && number(c.id) <= number(to));

const show = (r, ms) => {
  const out = [`[${r.kind} ${ms}ms] ${r.headline ? `**${r.headline}** ` : ""}${r.text}`];
  for (const b of r.blocks ?? []) {
    const s =
      b.type === "cards" ? b.items.map((i) => `${i.title}${i.path ? ` (${i.path})` : ""}`).join("; ")
      : b.type === "list" ? b.items.join("; ")
      : b.type === "table" ? [b.columns.map((c) => c.label), ...b.rows].slice(0, 7).map((row) => row.join(" , ")).join(" // ")
      : b.type === "chart" ? `${b.title ?? ""} ${b.unit ?? ""} ${b.series?.length ?? 0} lines: ${(b.series ?? []).map((x) => x.label ?? x.name).slice(0, 6).join("; ")}`
      : JSON.stringify(b);
    out.push(`  ${b.type}: ${s.slice(0, 520)}`);
  }
  if (r.scope?.length) out.push(`  scope: ${r.scope.map((c) => `${c.assumed ? "~" : ""}${c.key}=${c.value}`).join(" · ").slice(0, 400)}`);
  if (r.notes?.length) out.push(`  notes: ${r.notes.join(" / ").slice(0, 300)}`);
  if (r.sources?.length) out.push(`  sources: ${r.sources.map((s) => s.title).join(" | ")}`);
  if (r.actions?.length) out.push(`  actions: ${r.actions.map((a) => `${a.label}${a.path ? ` ${a.path}` : ""}`).join(" | ")}`);
  if (r.followups?.length) out.push(`  next: ${r.followups.map((f) => (f.text === f.label ? f.label : `${f.label} {${f.text}}`)).join(" | ")}`);
  const read = r.trace?.find((t) => t.subject === "request");
  if (read) out.push(`  read as: ${read.options[0].label}   [${read.reason ?? read.source}]`);
  else out.push(`  read as: (fixed route) ${(r.trace ?? []).map((t) => `${t.subject}:${t.choice ?? t.question}`).join(", ").slice(0, 160)}`);
  return out.join("\n");
};
async function hold(c) {
  const headers = { "Content-Type": "application/json", "X-IAMPARIS-Session": crypto.randomUUID() };
  const post = async (path, body) => (await fetch(api + path, { method: "POST", headers, body: JSON.stringify(body) })).json();
  let last = await post("/conversations", {});
  const { id } = last;
  const log = [], text = [`${c.id} ${c.persona} ${c.context ? `on ${c.context.path}` : ""}`];
  for (const [n, t] of c.turns.entries()) {
    const said = t.click ? last.messages.at(-1)?.reply?.followups?.[t.click - 1]?.text : t.text;
    const started = performance.now();
    const next = await post(`/conversations/${id}/turn`, { text: said, context: c.context ?? { path: "/" } }).catch((e) => ({ error: String(e) }));
    const ms = Math.round(performance.now() - started);
    text.push(`\n${n + 1}> ${t.click ? `(click ${t.click}) ` : ""}${said}\n  want: ${t.want}`);
    if (next.error) { text.push(`ERROR ${JSON.stringify(next.error)}`); log.push({ said, error: next.error }); continue; }
    last = next;
    const reply = next.messages.at(-1).reply;
    text.push(show(reply, ms));
    const { plan, ...rest } = reply;
    log.push({ said, want: t.want, ms, reply: { ...rest, rows: plan?.rows.length } });
  }
  writeFileSync(new URL(`${out}${c.id}.json`, here), JSON.stringify({ ...c, log }));
  writeFileSync(new URL(`${out}${c.id}.txt`, here), text.join("\n") + "\n");
}
const jobs = Math.min(4, Number(arg("--jobs", 4)));
await Promise.all(Array.from({ length: jobs }, async () => { for (let c; (c = queue.shift()); ) await hold(c).catch((e) => console.log(c.id, e)); }));
record(out.slice(0, -1), { script: "conversations/run.mjs", set: arg("--set", "conversations"), only: arg("--only") });
