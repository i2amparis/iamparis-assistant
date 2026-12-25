// Ask a running assistant every question, four conversations at a time, and keep what it says.
//   PORT=8783 bash evals/with.sh node evals/truth/ask.mjs [name] [only,ids]
import { writeFileSync, mkdirSync } from "node:fs";
import { execSync } from "node:child_process";
import { conversations } from "./questions.mjs";
const [name = "run", only] = process.argv.slice(2);
const api = `http://127.0.0.1:${process.env.PORT || 8783}/api`;
const here = new URL("./results/", import.meta.url);
mkdirSync(here, { recursive: true });
const todo = conversations.filter((c) => !only || only.split(",").some((id) => c[0].id === id));
const commit = execSync("git rev-parse --short HEAD", { cwd: new URL(".", import.meta.url) }).toString().trim();
const edited = execSync("git status --short apps data", { cwd: new URL("../../", import.meta.url) }).toString().trim().split("\n").filter(Boolean);
const started = new Date().toISOString();
const done = [];
let next = 0;
async function worker() {
  while (next < todo.length) {
    const turns = todo[next++];
    const headers = { "Content-Type": "application/json", "X-IAMPARIS-Session": crypto.randomUUID() };
    const post = async (path, body) => (await fetch(api + path, { method: "POST", headers, body: JSON.stringify(body) })).json();
    let conversation = await post("/conversations", {});
    for (const turn of turns) {
      const out = { ...turn, at: new Date().toISOString() };
      try {
        const said = await post(`/conversations/${conversation.id}/turn`, { text: turn.q });
        if (said.error) out.error = said.error;
        else {
          conversation = said;
          const { trace, plan, actions, followups, ...reply } = said.messages.at(-1).reply;
          out.line = trace?.find((d) => d.subject === "request")?.options?.[0]?.label;
          out.reply = { ...reply, planRows: plan?.rows.length };
        }
      } catch (error) { out.error = String(error); }
      done.push(out);
      if (done.length % 20 === 0) console.log(done.length);
    }
  }
}
await Promise.all(Array.from({ length: 4 }, worker));
done.sort((a, b) => (a.id < b.id ? -1 : 1));
writeFileSync(new URL(`${name}.json`, here), JSON.stringify({ commit, edited, started, ended: new Date().toISOString(), node: process.version, turns: done }, null, 1));
console.log(done.length, "turns,", done.filter((d) => d.error).length, "errors");
