import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { handleTurn } from "./turn.ts";
import type { Conversation } from "../shared/types.ts";
import type { Choose } from "../jev/client.ts";
import type { Results } from "../tools/results.ts";

const scope = "In workspace decarb-potentials, For model ATOM, scenario BAU, variable Housing Electricity Demand, region GREECE, in source unit ktoe: ";
const cases = [
  ["What is the value in 2018?", "value"],
  ["What is the absolute change from 2018 to 2030?", "absolute_change"],
  ["What is the percentage change from 2018 to 2030?", "percentage_change"],
  ["Does the value increase, decrease or stay unchanged between 2018 and 2030?", "direction"],
  ["What is the maximum reported value between 2018 and 2030, inclusive?", "maximum"],
] as const;
const fresh = (): Conversation => ({id:"scientific-test", title:"Test", messages:[]});
function noCalls() {
  const denied = vi.fn(async (): Promise<never> => { throw new Error("Unexpected external call"); });
  const api: Results = { distinct: denied, rows: denied, models: denied };
  const classify: Choose = denied;
  return {denied,api,classify};
}
beforeEach(() => {
  vi.stubEnv("IAM_HYBRID_DISCOVERY_ENABLED", "0");
  vi.stubEnv("IAM_HYBRID_DISCOVERY_MODE", "off");
  vi.stubEnv("IAM_DISCOVERY_ACTIVE_ENABLED", "0");
  vi.stubEnv("IAM_DISCOVERY_SHADOW_ENABLED", "0");
});
afterEach(() => vi.unstubAllEnvs());

describe("Phase 4G.6e.2 bounded scientific intent routing", () => {
  it.each(cases)("recognizes %s without returning unverified results", async (question, operation) => {
    const c=fresh(), f=noCalls();
    const reply=await handleTurn(c,{text:scope+question},f.api,f.classify);
    expect(reply.kind).toBe("error");
    expect(reply.text).toContain(`Recognized scientific operation: ${operation}`);
    expect(reply.text).toContain("No calculation was performed");
    expect(reply.trace.some(t=>t.subject==="scientific_intent")).toBe(true);
    expect(reply.plan).toBeUndefined();
    expect(reply.source).toBeUndefined();
    expect(f.denied).not.toHaveBeenCalled();
    expect(c).toEqual(fresh());
  });
  it("keeps existing locked data draft and pending choice unchanged",async()=>{
    const c=fresh(), f=noCalls();
    c.draft={filters:{workspace_code:["afolu"]},years:[],goal:"prior",lockedWorkspace:"afolu"};
    c.pending={kind:"review",token:"prior",options:[]};
    const before=structuredClone(c);
    const r=await handleTurn(c,{text:scope+cases[0][0]},f.api,f.classify);
    expect(r.kind).toBe("error");expect(c).toEqual(before);expect(f.denied).not.toHaveBeenCalled();
  });
  it("rejects unknown workspace before claiming a recognized request is supported",async()=>{
    const c=fresh(), f=noCalls();
    const r=await handleTurn(c,{text:scope.replace("decarb-potentials","unknown-code")+cases[0][0]},f.api,f.classify);
    expect(r.kind).toBe("error");expect(r.text).toContain("Unknown or ambiguous workspace");
    expect(f.denied).not.toHaveBeenCalled();
  });
  it("does not delegate these scientific requests even with active discovery flags",async()=>{
    vi.stubEnv("IAM_HYBRID_DISCOVERY_ENABLED", "1");
    vi.stubEnv("IAM_HYBRID_DISCOVERY_MODE", "active");
    vi.stubEnv("IAM_DISCOVERY_ACTIVE_ENABLED", "1");
    const c=fresh(), f=noCalls();
    const fetchSpy=vi.spyOn(globalThis,"fetch").mockImplementation(async()=>{throw new Error("Unexpected fetch")});
    try {
      const r=await handleTurn(c,{text:scope+cases[2][0]},f.api,f.classify);
      expect(r.kind).toBe("error");expect(r.text).toContain("percentage_change");
      expect(fetchSpy).not.toHaveBeenCalled();expect(f.denied).not.toHaveBeenCalled();
    } finally { fetchSpy.mockRestore(); }
  });
});
