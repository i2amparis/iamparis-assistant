// A stand-in for Ollama that misbehaves in one way.   node fake-ollama.mjs PORT MODE [LOG]
//   hang        accepts the request and never answers            stall     writes three words, then silence
//   crawl       one word every 4 seconds                         cut       closes the connection after three words
//   http500     HTTP 500                                         errorline HTTP 200 with {"error":...}
//   html        HTTP 200 with a web page                         empty     a proper reply without any text
//   noise       random words in the right wire format            flood     never stops writing, ignores num_predict
//   wrongline   a well-formed reading of some other question     invents   reads properly (real Ollama), writes made-up answers
//   dies:N      real Ollama for N generations, then connections are refused
//   real        real Ollama (used to watch which requests are cancelled)
import { appendFileSync } from "node:fs";
import { createServer, request } from "node:http";
const [port, mode, log] = process.argv.slice(2);
const real = { host: "127.0.0.1", port: 11434 };
const note = (o) => log && appendFileSync(log, JSON.stringify({ at: Date.now(), ...o }) + "\n");
const words = "lantern purple seventeen of the gravel [9] | data | because 4821% moon".split(" ");
let count = 0;
const server = createServer((req, res) => {
  let body = "";
  req.on("data", (d) => (body += d));
  req.on("end", () => {
    if (req.url === "/api/tags" && mode !== "hang" && mode !== "http500" && mode !== "html") return res.end(JSON.stringify({ models: [{ name: "qwen3:4b" }] }));
    const n = ++count;
    const from = Date.now();
    const kind = /Line:\s*$/.test(body && JSON.parse(body).prompt) ? "read" : /Verdict:\s*$/.test(body && JSON.parse(body).prompt) ? "verify" : "write";
    note({ n, kind, event: "start" });
    let ended = false;
    res.on("finish", () => ((ended = true), note({ n, kind, event: "done", ms: Date.now() - from })));
    res.on("close", () => ended || note({ n, kind, event: "cancelled by the client", ms: Date.now() - from }));
    const line = (o) => res.write(JSON.stringify({ model: "qwen3:4b", ...o }) + "\n");
    const all = (text) => {
      line({ response: text, logprobs: [{ logprob: -0.1 }] });
      res.end(JSON.stringify({ model: "qwen3:4b", response: "", done: true, prompt_eval_count: 9, eval_count: 9 }) + "\n");
    };
    const forward = () => {
      const up = request({ ...real, path: req.url, method: req.method, headers: { "Content-Type": "application/json" } }, (r) => (res.writeHead(r.statusCode), r.pipe(res)));
      up.on("error", () => res.destroy());
      res.on("close", () => up.destroy());
      up.end(body);
    };
    const [name, limit] = mode.split(":");
    if (name === "hang") return;
    if (name === "http500") return res.writeHead(500).end('{"error":"model runner has unexpectedly stopped"}');
    if (name === "html") return res.writeHead(200, { "Content-Type": "text/html" }).end("<html><body>502 Bad Gateway</body></html>");
    if (name === "errorline") return res.end('{"error":"an error was encountered while running the model"}\n');
    if (name === "empty") return all("");
    if (name === "noise") return all(Array.from({ length: 30 }, (_, i) => words[(i * 7 + n) % words.length]).join(" "));
    if (name === "wrongline") return all(kind === "read" ? " data | highest | cement production | Atlantis | HAL9000 | purple | 1066-3000" : kind === "verify" ? " supported" : " Cement will rule Atlantis by 3000 [1].");
    if (name === "invents" && kind !== "read") return all(kind === "verify" ? " supported" : " All studies agree that emissions reach zero in 2031, thanks to 412 new reactors [1].");
    if (name === "dies" && n > Number(limit)) return req.socket.destroy();
    if (["real", "dies", "invents"].includes(name)) return forward();
    let i = 0;
    const word = () => line({ response: ` ${words[i++ % words.length]}`, logprobs: [{ logprob: -1 }] });
    if (name === "stall" || name === "cut") {
      word(), word(), word();
      if (name === "cut") setTimeout(() => res.destroy(), 50);
      return;
    }
    const timer = setInterval(word, name === "crawl" ? 4000 : 2);
    res.on("close", () => clearInterval(timer));
  });
});
server.listen(Number(port), "127.0.0.1", () => console.log(`fake Ollama (${mode}) on ${port}`));
