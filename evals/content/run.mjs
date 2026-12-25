// Ask a running assistant every question in questions.txt and keep the whole replies.
//   PORT=8784 bash evals/with.sh node evals/content/run.mjs --api http://127.0.0.1:8784/api --name before [--only s.afolu,p.]
import { readFileSync, writeFileSync } from "node:fs";
const arg = (name, or) => {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? or : process.argv[i + 1];
};
const api = arg("api", "http://127.0.0.1:8784/api");
const name = arg("name", "try");
const only = arg("only", "").split(",").filter(Boolean);
const here = (file) => new URL(file, import.meta.url);
const list = readFileSync(here(arg("questions", "questions.txt")), "utf8")
  .split(/\r?\n/)
  .filter((l) => l && !l.startsWith("#"))
  .map((l) => l.split(" | ").map((s) => s.trim()))
  .filter(([id]) => !only.length || only.some((o) => id === o || id.startsWith(o)));
const post = async (path, body, session) =>
  (
    await fetch(api + path, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-IAMPARIS-Session": session },
      body: JSON.stringify(body),
    })
  ).json();
const out = [];
async function talk([id, ...turns]) {
  const session = crypto.randomUUID();
  const { id: conversation } = await post("/conversations", {}, session);
  for (const [i, text] of turns.entries()) {
    const started = performance.now();
    const next = await post(`/conversations/${conversation}/turn`, { text }, session);
    const reply = next.messages?.at(-1).reply ?? { kind: "error", text: JSON.stringify(next) };
    const { plan, trace, ...rest } = reply;
    out.push({ id: `${id}.${i + 1}`, text, ms: Math.round(performance.now() - started), reply: { ...rest, rows: plan?.rows.length } });
  }
}
const queue = [...list];
await Promise.all(
  Array.from({ length: Number(arg("jobs", 3)) }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) await talk(next).catch((e) => out.push({ id: `${next[0]}.x`, text: next[1], reply: { kind: "error", text: String(e) } }));
  }),
);
const order = new Map(list.map(([id], i) => [id, i]));
const place = ({ id }) => order.get(id.replace(/\.\w+$/, "")) * 10 + (Number(id.split(".").at(-1)) || 0);
out.sort((a, b) => place(a) - place(b));
const show = ({ id, text, reply: r }) =>
  [
    `### ${id}  ${text}`,
    `[${r.kind}] ${r.headline ? `**${r.headline}** ` : ""}${r.text ?? ""}`.replace(/\n+/g, " / "),
    ...(r.blocks ?? []).map((b) => `- ${b.type}: ${b.type === "cards" ? b.items.map((c) => c.title).join("; ") : b.type === "list" ? b.items.join("; ").slice(0, 300) : b.type === "table" ? b.rows.map((x) => x.join("=")).join("; ").slice(0, 420) : (b.title ?? "")}`),
    ...(r.sources?.length ? [`- sources: ${r.sources.map((s) => `[${s.n}] ${s.title} ${s.path ?? s.url ?? ""}`).join("; ")}`] : []),
    ...(r.actions?.length ? [`- actions: ${r.actions.map((a) => `${a.label} ${a.path ?? ""}`).join("; ")}`] : []),
    ...(r.followups?.length ? [`- next: ${r.followups.map((f) => f.label).join(" | ")}`] : []),
  ].join("\n");
writeFileSync(here(`results/${name}.json`), `${JSON.stringify(out, null, 1)}\n`);
writeFileSync(here(`results/${name}.md`), `${out.map(show).join("\n\n")}\n`);
console.log(`${out.length} replies in results/${name}.md`);
