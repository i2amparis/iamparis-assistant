import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Conversation } from "../shared/types.ts";
import { handleTurn } from "../turn/turn.ts";
import { liveResults, noneUnlessDown, ServiceUnavailable } from "./results.ts";

const ok = () => new Response(JSON.stringify({ data: ["World"] }));
const dropped = () => Promise.reject(new TypeError("fetch failed"));
const filters = { workspace_code: ["world-headed"] };

describe("an interrupted IAMPARIS service", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  const settle = async <T>(promise: Promise<T>) => {
    const result = promise.catch((error: unknown) => error);
    await vi.runAllTimersAsync();
    return result;
  };
  const stub = (...replies: (() => Response | Promise<Response>)[]) => {
    const fetch = vi.fn(() => Promise.resolve((replies.length > 1 ? replies.shift()! : replies[0])()));
    vi.stubGlobal("fetch", fetch);
    return fetch;
  };
  it("tries again after a dropped connection or a passing server error", async () => {
    const fetch = stub(dropped, () => new Response("", { status: 503 }), ok);
    expect(await settle(liveResults().distinct("region", filters))).toEqual(["World"]);
    expect(fetch).toHaveBeenCalledTimes(3);
  });
  it("gives up after three attempts, and at once after a timeout", async () => {
    const fetch = stub(dropped);
    expect(await settle(liveResults().distinct("region", filters))).toBeInstanceOf(ServiceUnavailable);
    expect(fetch).toHaveBeenCalledTimes(3);
    const slow = stub(() => Promise.reject(new DOMException("aborted", "TimeoutError")));
    expect(String(await settle(liveResults().distinct("region", filters)))).toContain("is not responding");
    expect(slow).toHaveBeenCalledTimes(1);
  });
  it("does not repeat a refused request", async () => {
    const fetch = stub(() => new Response("", { status: 400 }));
    expect(await settle(liveResults().distinct("region", filters))).not.toBeInstanceOf(ServiceUnavailable);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it("never reads an outage as missing data", () => {
    expect(() => noneUnlessDown(new ServiceUnavailable("down"))).toThrow("down");
    expect(noneUnlessDown(new Error("too large"))).toEqual([]);
  });
  it("tells the user in plain words and keeps the query", async () => {
    stub(dropped);
    const draft = {
      filters: { ...filters, variable: ["Primary Energy"], region: ["IND"], modelName: ["gcam"], scenario: ["PR_NDC_CP"] },
      years: [], goal: "Primary energy in India",
    };
    const c: Conversation = { id: "c", title: "", messages: [], draft: structuredClone(draft), pending: { token: "t", kind: "review", options: [] } };
    const reply = (await settle(handleTurn(c, { text: "now for China" }, liveResults(), async () => ({})))) as { kind: string; text: string };
    expect(reply.kind).toBe("error");
    expect(reply.text).toContain("cannot be reached right now");
    expect(reply.text).toContain("Your query is unchanged: Primary Energy in India");
    expect(reply.text).not.toContain("fetch failed");
    expect(c.draft).toEqual(draft);
  });
});
