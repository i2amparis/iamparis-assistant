// Start an assistant from a frozen copy (snapshot.sh), talk to it, stop it.
import { spawn } from "node:child_process";
import { mkdirSync, openSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
export const here = (p) => new URL(p, import.meta.url).pathname.replace(/^\/(\w:)/, "$1");
const children = new Set();
const stopAll = () => children.forEach((c) => c.kill());
process.on("exit", stopAll);
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => process.exit(1));
export function run(command, args, options = {}) {
  const child = spawn(command, args, { stdio: "ignore", ...options });
  children.add(child);
  child.on("exit", () => children.delete(child));
  return child;
}
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function fake(kind, port, mode, ...rest) {
  const child = run(process.execPath, [here(`./fake-${kind}.mjs`), String(port), mode, ...rest]);
  await sleep(300);
  return child;
}
export async function serve(root, port, env = {}) {
  const dir = `${tmpdir()}/assistant-modes`;
  mkdirSync(dir, { recursive: true });
  const db = `${dir}/${port}.db`;
  for (const end of ["", "-wal", "-shm"]) rmSync(db + end, { force: true });
  const out = openSync(`${dir}/${port}.log`, "w");
  const child = run(process.execPath, ["--import", "tsx", "src/index.ts"], {
    cwd: `${root}/apps/server`,
    stdio: ["ignore", out, out],
    env: { ...process.env, PORT: String(port), DATABASE_PATH: db, ASSISTANT_DEBUG: "1", IAM_CLASSIFIER_PROVIDER: "ollama", OLLAMA_MODEL: "qwen3:4b", ...env },
  });
  const api = `http://127.0.0.1:${port}/api`;
  for (let i = 0; i < 120; i++) {
    if (child.exitCode !== null) throw new Error(`the server stopped, see ${dir}/${port}.log`);
    if (await fetch(`http://127.0.0.1:${port}/`).then(() => true, () => false)) return { api, child, stop: () => child.kill() };
    await sleep(250);
  }
  throw new Error("the server did not start");
}
const headers = (session) => ({ "Content-Type": "application/json", "X-IAMPARIS-Session": session });
export async function open(api) {
  const session = crypto.randomUUID();
  const { id } = await (await fetch(`${api}/conversations`, { method: "POST", headers: headers(session), body: "{}" })).json();
  return { api, session, id };
}
export const stored = async (c) => (await fetch(`${c.api}/conversations/${c.id}`, { headers: headers(c.session) })).json();
/** One turn, read as the web page reads it: when the first sign of life, the first sentence and the end came. */
export async function ask(c, text, { signal, onEvent } = {}) {
  const from = performance.now();
  const out = { text, events: [] };
  const response = await fetch(`${c.api}/conversations/${c.id}/turn`, {
    method: "POST",
    headers: { ...headers(c.session), Accept: "text/event-stream" },
    body: JSON.stringify({ text, context: { path: "/" } }),
    signal,
  });
  out.status = response.status;
  if (!response.ok) return { ...out, ms: Math.round(performance.now() - from), error: (await response.json()).error };
  let buffer = "";
  for await (const chunk of response.body.pipeThrough(new TextDecoderStream())) {
    buffer += chunk;
    const parts = buffer.split("\n\n");
    buffer = parts.pop();
    for (const part of parts) {
      const event = /^event: (.*)$/m.exec(part)?.[1];
      const data = JSON.parse(part.split("\n").filter((l) => l.startsWith("data: ")).map((l) => l.slice(6)).join("\n") || "null");
      const ms = Math.round(performance.now() - from);
      out.events.push({ ms, event, ...(event === "done" ? {} : { data }) });
      if (event === "done") out.reply = data.messages.at(-1).reply;
      if (event === "error") out.error = data.error;
      onEvent?.(event, data);
    }
  }
  out.ms = Math.round(performance.now() - from);
  return out;
}
export const median = (v) => [...v].sort((a, b) => a - b)[v.length >> 1];
