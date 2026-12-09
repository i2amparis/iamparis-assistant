import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { handleTurn } from "./turn.ts";
import type { Choose } from "../jev/client.ts";
import type { Conversation, Filters, Dimension, ResultRow } from "../shared/types.ts";
import type { Results } from "../tools/results.ts";
import { knownRegions, matchOption, regionName } from "../tools/catalog.ts";

const rows: ResultRow[] = [
  { workspace_code: "decarb-potentials", modelName: "ATOM", scenario: "BAU", variable: "Housing Electricity Demand", region: "GREECE", unit: "ktoe", years: { "2030": 1740 } },
  { workspace_code: "buildings-transf", modelName: "PRIMES-Buildings", scenario: "Baseline", variable: "Number of buildings", region: "EU27noUK", unit: "million buildings", years: { "2030": 200 } },
  { workspace_code: "world-headed", modelName: "gcam", scenario: "Baseline", variable: "Emissions|CO2", region: "World", unit: "Mt CO2/yr", years: { "2030": 10 } },
];
const newConversation = (): Conversation => ({ id: "test", title: "Test", messages: [] });
function fixture() {
  const calls: Filters[] = [];
  const selected = (filters: Filters) => rows.filter(r => Object.entries(filters).every(([d,v]) => !v?.length || v.includes(r[d as Dimension] ?? "")));
  const api: Results = {
    async distinct(dimension, filters) { calls.push(structuredClone(filters)); return [...new Set(selected(filters).map(r => r[dimension]!).filter(Boolean))]; },
    async rows(filters) { calls.push(structuredClone(filters)); return structuredClone(selected(filters)); },
  };
  const questions: string[][] = [];
  const classifier: Choose = async asked => {
    questions.push(Object.keys(asked));
    return Object.fromEntries(Object.entries(asked).map(([k,q]) => {
      const choice = k === "route" ? "analysis" : k === "study" ? "world-headed" : k === "request" ? "refine" : undefined;
      return [k,{ question:q.question, options:q.options, choice, probabilities:choice ? {[choice]:0.99} : {}, noneProbability:choice ? 0.01 : 0.99, ms:0, source:"jev" }];
    }));
  };
  return {api,calls,questions,classifier};
}
const request = "In workspace decarb-potentials, show Housing Electricity Demand in GREECE in 2030";
function onlyWorkspace(calls: Filters[], code: string) {
  expect(calls.length).toBeGreaterThan(0);
  for (const f of calls) expect(f.workspace_code).toEqual([code]);
}
beforeEach(() => {
  vi.stubEnv("IAM_HYBRID_DISCOVERY_ENABLED", "0");
  vi.stubEnv("IAM_HYBRID_DISCOVERY_MODE", "off");
  vi.stubEnv("IAM_DISCOVERY_ACTIVE_ENABLED", "0");
  vi.stubEnv("IAM_DISCOVERY_SHADOW_ENABLED", "0");
});
afterEach(() => vi.unstubAllEnvs());

describe("Phase 4G.6e.1 explicit workspace routing", () => {
  it("takes a literal code before the classifier can replace it", async () => {
    const c = newConversation(), f = fixture();
    const r = await handleTurn(c, {text:request}, f.api, f.classifier);
    expect(r.kind).toBe("result");
    expect(r.plan?.filters.workspace_code).toEqual(["decarb-potentials"]);
    expect(c.draft?.lockedWorkspace).toBe("decarb-potentials");
    expect(c.draft?.assumed).not.toContain("workspace_code");
    expect(f.questions.flat()).not.toContain("study");
    onlyWorkspace(f.calls,"decarb-potentials");
  });
  it("rejects unknown and compound codes without native data calls or state mutation", async () => {
    const c = newConversation(), f = fixture();
    await handleTurn(c,{text:request},f.api,f.classifier);
    const before = structuredClone(c);
    f.calls.length=0; f.questions.length=0;
    for (const code of ["decarb-potentials-extra", "decarb-potentials and buildings-transf", "DECARB-POTENTIALS"]) {
      const r=await handleTurn(c,{text:`In workspace ${code}, show data in 2030`},f.api,f.classifier);
      expect(r.kind).toBe("error");
      expect(c).toEqual(before);
    }
    expect(f.calls).toEqual([]);expect(f.questions).toEqual([]);
  });
  it("routes a simple catalogue request to the explicitly selected workspace", async () => {
    const c = newConversation(),f=fixture();
    const r=await handleTurn(c,{text:"In workspace buildings-transf, Which models are available across all source units?"},f.api,f.classifier);
    expect(r.kind).toBe("answer");expect(r.facts).toEqual(["PRIMES-Buildings"]);
    expect(r.filters?.workspace_code).toEqual(["buildings-transf"]);
    expect(c.draft?.lockedWorkspace).toBe("buildings-transf");
    expect(f.questions).toEqual([]);onlyWorkspace(f.calls,"buildings-transf");
  });
  it("does not replace a scoped catalogue question with the unfiltered shortcut",async()=>{
    const c=newConversation(),f=fixture();
    const r=await handleTurn(c,{text:"In workspace decarb-potentials, Which models are available across all source units for scenario BAU?"},f.api,f.classifier);
    // Full filter-aware discovery is not implemented by this patch.
    expect(r.trace.some(t=>t.question.startsWith("Listing the"))).toBe(false);
    expect(c.draft?.lockedWorkspace).toBe("decarb-potentials");
    onlyWorkspace(f.calls,"decarb-potentials");
  });
  it("does not search other workspaces for a named unavailable region",async()=>{
    const c=newConversation(),f=fixture();
    await handleTurn(c,{text:request},f.api,f.classifier);
    // Choose an unambiguous exact region label from the real catalogue, absent in this fixture.
    const outside=knownRegions.find(o=>o.id!=="GREECE" && o.id!=="EU27noUK" && (regionName(o.id) ?? o.id).toLowerCase()!==(regionName("GREECE") ?? "GREECE").toLowerCase() && /^[A-Z0-9_]{3,30}$/.test(o.id) && matchOption(knownRegions,`same for ${o.id}`)?.id===o.id);
    expect(outside).toBeDefined();f.calls.length=0;
    const r=await handleTurn(c,{text:`same for ${outside!.id}`},f.api,f.classifier);
    expect(r.kind).toBe("review");expect(c.draft?.filters.workspace_code).toEqual(["decarb-potentials"]);
    onlyWorkspace(f.calls,"decarb-potentials");
  });
  it("clarifies a scoped referential catalogue follow-up rather than broadening it",async()=>{
    const c=newConversation(),f=fixture();
    await handleTurn(c,{text:request},f.api,f.classifier);
    f.calls.length=0;
    const r=await handleTurn(c,{text:"And which variables are available for the same scenario?"},f.api,f.classifier);
    expect(r.kind).toBe("review");expect(c.draft?.filters.workspace_code).toEqual(["decarb-potentials"]);
    expect(f.calls).toEqual([]);
  });
  it("permits an explicit new workspace even with a pending review",async()=>{
    const c=newConversation(),f=fixture();
    await handleTurn(c,{text:request},f.api,f.classifier);f.calls.length=0;
    const r=await handleTurn(c,{text:"In workspace buildings-transf, show Number of buildings in 2030"},f.api,f.classifier);
    expect(r.kind).toBe("result");expect(c.draft?.lockedWorkspace).toBe("buildings-transf");
    expect(r.plan?.filters.workspace_code).toEqual(["buildings-transf"]);onlyWorkspace(f.calls,"buildings-transf");
  });
  it("does not change workspaces when a scenario label is absent",async()=>{
    const c=newConversation(),f=fixture();
    await handleTurn(c,{text:"In workspace decarb-potentials, show Housing Electricity Demand for scenario BENCHMARK_ABSENT_SCENARIO in 2030"},f.api,f.classifier);
    // This checks workspace isolation only, not whether the scenario was correctly handled.
    expect(c.draft?.lockedWorkspace).toBe("decarb-potentials");
    onlyWorkspace(f.calls,"decarb-potentials");
  });
  it("updates the lock after an explicit UI workspace selection",async()=>{
    const c=newConversation(),f=fixture();
    const first=await handleTurn(c,{text:request},f.api,f.classifier);
    expect(first.kind).toBe("result");
    const menu=await handleTurn(c,{token:first.token!,option:"edit:workspace_code"},f.api,f.classifier);
    expect(menu.options?.some(o=>o.id==="buildings-transf")).toBe(true);
    f.calls.length=0;
    await handleTurn(c,{token:menu.token!,option:"buildings-transf"},f.api,f.classifier);
    expect(c.draft?.lockedWorkspace).toBe("buildings-transf");
    expect(c.draft?.filters.workspace_code).toEqual(["buildings-transf"]);
    onlyWorkspace(f.calls,"buildings-transf");
  });
  it("does not carry the lock to a new conversation",async()=>{
    const a=newConversation(),b=newConversation(),f=fixture();
    await handleTurn(a,{text:request},f.api,f.classifier);f.calls.length=0;
    await handleTurn(b,{text:"Show emissions in the World in 2030"},f.api,f.classifier);
    expect(b.draft?.lockedWorkspace).toBeUndefined();expect(b.draft?.filters.workspace_code).toEqual(["world-headed"]);
    expect(a.draft?.lockedWorkspace).toBe("decarb-potentials");
  });
});
