import { createServer, type RequestListener } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import { complete } from "./llm.ts";

const stops: (() => void)[] = [];
/** A stand-in for Ollama. */
async function ollama(answer: RequestListener) {
  const server = createServer(answer);
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  stops.push(() => (server.closeAllConnections(), server.close()));
  vi.stubEnv("IAM_CLASSIFIER_PROVIDER", "ollama");
  vi.stubEnv("OLLAMA_BASE_URL", `http://127.0.0.1:${(server.address() as AddressInfo).port}`);
}
afterEach(() => {
  stops.splice(0).forEach((s) => s());
  vi.unstubAllEnvs();
});
const line = (o: object) => `${JSON.stringify(o)}\n`;

describe("the local model", () => {
  it("reads a reply that comes in pieces", async () => {
    await ollama((_, r) => {
      const whole = line({ response: "Wind é" }) + line({ response: " grows" }) + line({ done: true, model: "m", prompt_eval_count: 5, eval_count: 2 });
      const bytes = Buffer.from(whole);
      r.write(bytes.subarray(0, 20));
      setTimeout(() => r.end(bytes.subarray(20)), 20);
    });
    expect(await complete({ system: "", user: "" })).toMatchObject({ text: "Wind é grows", model: "m", tokens: { input: 5, output: 2 } });
  });
  it("closes the connection when the reader leaves in the middle of a reply", async () => {
    let closed = false;
    await ollama((_, r) => {
      r.on("close", () => (closed = true));
      r.write(line({ response: "Wind" }));
    });
    const reader = new AbortController();
    const reason = new Error("left");
    const reply = complete({ system: "", user: "", signal: reader.signal, onText: () => reader.abort(reason) });
    await expect(reply).rejects.toBe(reason);
    await vi.waitFor(() => expect(closed).toBe(true));
  });
  it("asks nothing when the reader has already left", async () => {
    let asked = 0;
    await ollama((_, r) => (asked++, r.end()));
    await expect(complete({ system: "", user: "", signal: AbortSignal.abort(new Error("left")) })).rejects.toThrow("left");
    expect(asked).toBe(0);
  });
  it("gives up on a model that stalls after its first word", async () => {
    vi.stubEnv("OLLAMA_TIMEOUT", "1");
    await ollama((_, r) => void r.write(line({ response: "Wind" })));
    await expect(complete({ system: "", user: "" })).rejects.toThrow("too slow");
  });
  it("is left alone for a minute after that, then asked again", async () => {
    let asked = 0;
    await ollama((_, r) => (asked++, r.end(line({ response: "Wind", done: true }))));
    await expect(complete({ system: "", user: "" })).rejects.toThrow("lately");
    expect(asked).toBe(0);
    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 61_000 });
    expect((await complete({ system: "", user: "" })).text).toBe("Wind");
    vi.useRealTimers();
  });
  it("is only busy when other calls do finish", async () => {
    vi.stubEnv("OLLAMA_TIMEOUT", "1");
    await ollama((q, r) => {
      let body = "";
      q.on("data", (d) => (body += d)).on("end", () => {
        if (!body.includes("stuck")) r.end(line({ response: "Wind", done: true }));
      });
    });
    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 200_000 });
    const stuck = complete({ system: "", user: "stuck" });
    vi.setSystemTime(Date.now() + 10);
    await complete({ system: "", user: "" });
    await expect(stuck).rejects.toThrow("too slow");
    expect((await complete({ system: "", user: "" })).text).toBe("Wind");
    vi.useRealTimers();
  });
});
