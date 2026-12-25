// Talk to a running assistant and print what it says.
//   node evals/talk.mjs [--api http://127.0.0.1:8798/api] "message" "#2" --- "new conversation" ...
// "#n" clicks option n of the last reply; "---" starts a new conversation.
const args = process.argv.slice(2);
let api = "http://127.0.0.1:8798/api";
if (args[0] === "--api") [, api] = args.splice(0, 2);
const headers = {
  "Content-Type": "application/json",
  "X-IAMPARIS-Session": crypto.randomUUID(),
};
const post = async (path, body) =>
  (await fetch(api + path, { method: "POST", headers, body: JSON.stringify(body) })).json();
let conversation;
for (const message of args) {
  if (message === "---") {
    conversation = undefined;
    console.log("\n==========");
    continue;
  }
  conversation ??= await post("/conversations", {});
  const last = conversation.messages.at(-1)?.reply;
  const click = /^#(\d+)$/.exec(message);
  const option = click && last?.options?.[Number(click[1]) - 1];
  const started = performance.now();
  const next = await post(
    `/conversations/${conversation.id}/turn`,
    option ? { token: last.token, option: option.id } : { text: message },
  );
  const ms = Math.round(performance.now() - started);
  console.log(`\n> ${message}${option ? ` (${option.label})` : ""}`);
  if (next.error) {
    console.log("ERROR", next.error);
    continue;
  }
  conversation = next;
  const r = next.messages.at(-1).reply;
  console.log(`[${r.kind} ${ms}ms] ${r.title ? `${r.title}: ` : ""}${r.text}`);
  for (const f of (r.facts ?? []).slice(0, 6)) console.log("  •", f);
  if (r.plan) console.log(`  plan: ${r.plan.rows.length} rows ${JSON.stringify(r.filters).slice(0, 300)}`);
  if (r.studies) console.log("  studies:", r.studies.map((s) => s.title).join(" | "));
  if (r.apps) console.log("  apps:", r.apps.map((a) => a.title).join(" | "));
  if (r.actions) console.log("  actions:", r.actions.map((a) => `${a.label}→${a.path ?? a.type}`).join(" | "));
  if (r.options) console.log("  options:", r.options.slice(0, r.featured ?? 6).map((o) => o.label).join(" | "), r.options.length);
  if (r.followups) console.log("  next:", r.followups.map((o) => o.label ?? o).join(" | "));
}
