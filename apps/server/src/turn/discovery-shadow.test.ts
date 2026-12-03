import { afterEach, describe, expect, it, vi } from "vitest";
import { handleTurn } from "./turn.ts";
import { targets } from "../integrations/discovery-v1/schema.ts";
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
const observation=(r: Awaited<ReturnType<typeof handleTurn>>)=>r.trace.find(x=>x.subject==="hybrid-discovery-shadow");
function mode(m:string){vi.stubEnv("IAM_HYBRID_DISCOVERY_ENABLED",m==="off"?"0":"1");vi.stubEnv("IAM_HYBRID_DISCOVERY_MODE",m);vi.stubEnv("IAM_DISCOVERY_SHADOW_ENABLED","1");vi.stubEnv("IAM_DISCOVERY_SHADOW_BUDGET_MS","1500");}
function mockConfig(){vi.stubEnv("IAM_DISCOVERY_API_KEY","local-mock-key");vi.stubEnv("IAM_DISCOVERY_BASE_URL","http://127.0.0.1:8000");}
const digest="a".repeat(64), snapshot="00000000-0000-4000-8000-000000000001";
const json=(x:unknown)=>new Response(JSON.stringify(x),{headers:{"Content-Type":"application/json"}});
function mockRemote(){return vi.fn(async (url: string,init?:RequestInit)=>String(url).endsWith("/capabilities")?json({schema_version:"1.0",engine:"iam-data-chatbot",discovery:{targets:[...targets],max_options:500,year_modes:["all","discrete","range"],stateful:false},source_digest:digest}):json({...JSON.parse(String(init?.body)),engine:"iam-data-chatbot",status:"ok",options:[{value:"2030",label:"2030",series_count:1}],provenance:{snapshot_id:snapshot,cache_timestamp:null,source_digest:digest,matched_series_count:1}}));}

afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});
describe("Phase 4D handleTurn shadow",()=>{
  it("shadow calls Python, leaves native reply and conversation unchanged",async()=>{
    const a=fixture(),b=structuredClone(a);const historyBefore=structuredClone(a.messages);mode("off");const baseline=await handleTurn(a,{text},api,manual);
    mode("shadow");mockConfig();const remote=mockRemote();vi.stubGlobal("fetch",remote);
    const r=await handleTurn(b,{text},api,manual);
    expect(remote).toHaveBeenCalledTimes(2);expect(observation(r)?.reason).toContain("status=ok; target=year");expect(observation(r)?.choice).toBe("native");
    // Native preview may mint random tokens or validation timestamps; those are not shadow changes.
    expect(r.kind).toBe(baseline.kind);expect(r.text).toBe(baseline.text);expect(r.filters).toEqual(baseline.filters);expect(r.years).toEqual(baseline.years);expect(r.state).toEqual(baseline.state);expect(r.actions).toEqual(baseline.actions);expect(r.plan?.rows).toEqual(baseline.plan?.rows);expect(b.draft).toEqual(a.draft);expect(a.messages).toEqual(historyBefore);expect(b.messages).toEqual(historyBefore);
    expect(r).not.toHaveProperty("discovery");expect(r).not.toHaveProperty("discovery_error");
  });
  it("remote failure does not replace native reply",async()=>{
    mode("off");const baseline=await handleTurn(fixture(),{text},api,manual);mode("shadow");mockConfig();vi.stubGlobal("fetch",vi.fn(async()=>{throw Error("secret");}));
    const r=await handleTurn(fixture(),{text},api,manual);expect(r.kind).toBe(baseline.kind);expect(r.text).toBe(baseline.text);expect(observation(r)?.reason).toBe("TRANSPORT; native retained");
  });
  it("active does not execute shadow or delegate",async()=>{mode("active");mockConfig();const remote=mockRemote();vi.stubGlobal("fetch",remote);const r=await handleTurn(fixture(),{text},api,manual);expect(observation(r)).toBeUndefined();expect(remote).not.toHaveBeenCalled();});
  it.skipIf(process.env.IAM_DISCOVERY_SHADOW_LIVE!=="1")("live Python + real handleTurn with deterministic native fixture",async()=>{
    mode("shadow");vi.stubEnv("IAM_DISCOVERY_SHADOW_BUDGET_MS","5000");
    const r=await handleTurn(fixture(),{text},api,manual);const observed=observation(r);
    expect(observed?.outcome).toBe("accepted");expect(observed?.reason).toContain("status=ok; target=year");expect(observed?.reason).toContain("comparison=not_comparable");expect(observed?.choice).toBe("native");
    console.log("PHASE4D-LIVE-SHADOW",JSON.stringify(observed));
  });
});
