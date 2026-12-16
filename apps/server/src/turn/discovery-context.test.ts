import { afterEach, describe, expect, it, vi } from "vitest";
import { handleTurn } from "./turn.ts";
import { buildPlan } from "./analysis.ts";
import type { Conversation, Draft, ResultRow } from "../shared/types.ts";
import type { Results } from "../tools/results.ts";
import type { Choose } from "../jev/client.ts";

const row: ResultRow = { workspace_code:"world-headed", variable:"Capacity|Electricity|Wind", region:"EU", modelName:"gcam", scenario:"PR_Baseline", unit:"GW", years:{"2030":0,"2050":20} };
const api: Results = {
  async distinct(dimension){ return [row[dimension]!]; },
  async rows(){ return [structuredClone(row)]; },
};
const manual: Choose = async questions=>Object.fromEntries(Object.entries(questions).map(([k,q])=>[k,{question:q.question,options:q.options,probabilities:{},ms:0,source:"jev",error:"not configured"}]));
function fixture(): Conversation {
  const draft: Draft={filters:{workspace_code:[row.workspace_code!],variable:[row.variable],region:[row.region],modelName:[row.modelName],scenario:[row.scenario]},years:[],goal:"Explicit scope"};
  const pending={kind:"review" as const,token:"review-token",options:[]};
  const plan=buildPlan(draft,[row]);
  return {id:"c",title:"Test",draft,pending,messages:[{id:"m",role:"assistant",text:"Result",reply:{kind:"result",text:"Result",trace:[],token:pending.token,filters:structuredClone(draft.filters),years:[],plan,state:{draft:structuredClone(draft),pending:{kind:"review"}}}}]};
}
const text="Which years have data for this?";
const observation=(r: Awaited<ReturnType<typeof handleTurn>>)=>r.trace.find(x=>x.subject==="hybrid-discovery");
function mode(m:string){vi.stubEnv("IAM_HYBRID_DISCOVERY_ENABLED",m==="off"?"0":"1");vi.stubEnv("IAM_HYBRID_DISCOVERY_MODE",m);}
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});
describe("Phase 4B handleTurn observation",()=>{
  it("off leaves the native reply without an observation",async()=>{mode("off");const r=await handleTurn(fixture(),{text},api,manual);expect(observation(r)).toBeUndefined();});
  it("shadow records the prior verified scope without replacing native output",async()=>{
    mode("off");const baseline=await handleTurn(fixture(),{text},api,manual);
    mode("shadow");const remote=vi.fn(()=>{throw new Error("unexpected network");});vi.stubGlobal("fetch",remote);
    const r=await handleTurn(fixture(),{text},api,manual);
    expect(observation(r)?.reason).toContain("shadow: shadow (exact-contextual-discovery)");
    expect(r.kind).toBe(baseline.kind);expect(r.text).toBe(baseline.text);expect(r.filters).toEqual(baseline.filters);expect(remote).not.toHaveBeenCalled();
  });
  it("active still records eligibility only",async()=>{mode("active");const r=await handleTurn(fixture(),{text},api,manual);expect(observation(r)?.reason).toContain("active: delegate");expect(observation(r)?.choice).toBe("native");});
  it("stale scope is not delegated",async()=>{mode("shadow");const c=fixture();c.draft!.filters.region=["IND"];const r=await handleTurn(c,{text},api,manual);expect(observation(r)?.reason).toContain("native (pending)");});
});
