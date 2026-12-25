// A stand-in for the results API and the model registry.   node fake-results.mjs PORT MODE CACHEDIR [LOG]
// Good answers are read once from the live services (reads only) and kept in CACHEDIR; faults are added here.
//   stall (half an answer, then silence) | ok | slow:MS | hang | http500 | html | cut | empty (HTTP 200, no data)
//   flaky:P          P percent of requests fail (fixed by a seed)
//   rows:MODE        only the numbers fail, lists work             lists:COLUMN   only lists of that column fail (HTTP 500)
//   after:N          works for N requests, then HTTP 500
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
const [port, given, cache, log] = process.argv.slice(2);
mkdirSync(cache, { recursive: true });
let count = 0;
let seed = 7;
const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const flying = new Map();
async function good(path, method, body) {
  const file = `${cache}/${createHash("sha1").update(path + body).digest("hex")}.json`;
  if (existsSync(file)) return readFileSync(file, "utf8");
  if (!flying.has(file))
    flying.set(
      file,
      (async () => {
        const base = path.startsWith("/items/") ? "https://cms.iamparis.eu" : "https://api.iamparis.eu";
        const r = await fetch(base + path, { method, headers: { "Content-Type": "application/json" }, body: method === "POST" ? body : undefined });
        if (!r.ok) throw new Error(`live: ${r.status}`);
        const text = await r.text();
        writeFileSync(file, text);
        return text;
      })().finally(() => flying.delete(file)),
    );
  return flying.get(file);
}
createServer((req, res) => {
  let body = "";
  req.on("data", (d) => (body += d));
  req.on("end", async () => {
    // Only the two read endpoints are ever passed on.
    if (!/^\/(results\/(distinct)?|items\/models\?.*)$/.test(req.url)) return res.writeHead(404).end();
    const n = ++count;
    const from = Date.now();
    const column = req.url === "/results/distinct" ? JSON.parse(body).column : undefined;
    let [mode, arg] = given.split(":");
    if (mode === "rows") mode = req.url === "/results/" ? arg : "ok";
    if (mode === "lists") mode = column === arg ? "http500" : "ok";
    if (mode === "after") mode = n > Number(arg) ? "http500" : "ok";
    if (mode === "flaky") mode = random() * 100 < Number(arg) ? "http500" : "ok";
    let ended = false;
    const note = (event) => log && appendFileSync(log, JSON.stringify({ at: Date.now(), n, url: req.url.slice(0, 30), column, mode, event, ms: Date.now() - from }) + "\n");
    res.on("finish", () => ((ended = true), note("done")));
    res.on("close", () => ended || note("cancelled by the client"));
    if (mode === "hang") return;
    if (mode === "http500") return res.writeHead(500).end('{"detail":"database is down"}');
    if (mode === "html") return res.writeHead(200, { "Content-Type": "text/html" }).end("<html><body>Maintenance</body></html>");
    if (mode === "empty") return res.end('{"data":[]}');
    try {
      const text = await good(req.url, req.method, body);
      if (mode === "slow") await new Promise((r) => setTimeout(r, Number(arg)));
      if (mode === "stall") return res.write(text.slice(0, text.length >> 1));
      if (mode === "cut") {
        res.write(text.slice(0, text.length >> 1));
        return setTimeout(() => res.destroy(), 30);
      }
      res.end(text);
    } catch {
      res.writeHead(502).end();
    }
  });
}).listen(Number(port), "127.0.0.1", () => console.log(`fake results (${given}) on ${port}`));
