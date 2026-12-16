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
const text="Which years have data for this across all source units?";
const observation=(r: Awaited<ReturnType<typeof handleTurn>>)=>r.trace.find(x=>x.subject==="hybrid-discovery-active");
function mode(m:string){vi.stubEnv("IAM_HYBRID_DISCOVERY_ENABLED",m==="off"?"0":"1");vi.stubEnv("IAM_HYBRID_DISCOVERY_MODE",m);vi.stubEnv("IAM_DISCOVERY_ACTIVE_ENABLED","1");vi.stubEnv("IAM_DISCOVERY_ACTIVE_BUDGET_MS","1500");}
function mockConfig(){vi.stubEnv("IAM_DISCOVERY_API_KEY","local-mock-key");vi.stubEnv("IAM_DISCOVERY_BASE_URL","http://127.0.0.1:8000");}
const digest="a".repeat(64), snapshot="00000000-0000-4000-8000-000000000001";
const json=(x:unknown)=>new Response(JSON.stringify(x),{headers:{"Content-Type":"application/json"}});
function mockRemote(){return vi.fn(async (url: string,init?:RequestInit)=>String(url).endsWith("/capabilities")?json({schema_version:"1.0",engine:"iam-data-chatbot",discovery:{targets:[...targets],max_options:500,year_modes:["all","discrete","range"],stateful:false},source_digest:digest}):json({...JSON.parse(String(init?.body)),engine:"iam-data-chatbot",status:"ok",options:[{value:"2030",label:"2030",series_count:1}],provenance:{snapshot_id:snapshot,cache_timestamp:null,source_digest:digest,matched_series_count:1}}));}

afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});
const nativeCalls=()=>({distinct:vi.fn(api.distinct),rows:vi.fn(api.rows)});
describe("Phase 4E handleTurn active",()=>{
  it("delegates explicit all-unit discovery without native execution or mutation",async()=>{
    const c=fixture(),before=structuredClone(c),native=nativeCalls(),classifier=vi.fn(manual);mode("active");mockConfig();const remote=mockRemote();vi.stubGlobal("fetch",remote);
    const r=await handleTurn(c,{text},native,classifier);
    expect(r.kind).toBe("answer");expect(r.text).toContain("all source units");expect(r).toHaveProperty("discovery.status","ok");expect(r).toHaveProperty("discovery.options.0.value","2030");expect(observation(r)?.choice).toBe("python-discovery");expect(remote).toHaveBeenCalledTimes(2);
    expect(native.rows).not.toHaveBeenCalled();expect(native.distinct).not.toHaveBeenCalled();expect(classifier).not.toHaveBeenCalled();expect(c).toEqual(before);expect(r.state?.draft).toEqual(before.draft);for(const field of ["plan","options","token","actions"])expect(r).not.toHaveProperty(field);
  });
  it("no_data is returned without native fallback",async()=>{
    mode("active");mockConfig();const remote=vi.fn(async (url:string,init?:RequestInit)=>String(url).endsWith("/capabilities")?mockRemote()(url,init):json({...JSON.parse(String(init?.body)),engine:"iam-data-chatbot",status:"no_data",options:[],provenance:{snapshot_id:snapshot,cache_timestamp:null,source_digest:digest,matched_series_count:0}}));vi.stubGlobal("fetch",remote);const c=fixture(),before=structuredClone(c),native=nativeCalls();const r=await handleTurn(c,{text},native,manual);expect(r).toHaveProperty("discovery.status","no_data");expect(native.rows).not.toHaveBeenCalled();expect(c).toEqual(before);
  });
  it("integrity failure fails closed without native execution",async()=>{
    mode("active");mockConfig();vi.stubGlobal("fetch",vi.fn(async()=>json({})));const c=fixture(),before=structuredClone(c),native=nativeCalls();const r=await handleTurn(c,{text},native,manual);expect(r.kind).toBe("error");expect(r).toHaveProperty("discovery_error.code","INVALID_RESPONSE");expect(native.rows).not.toHaveBeenCalled();expect(native.distinct).not.toHaveBeenCalled();expect(c).toEqual(before);
  });
  it("transient transport error returns marked native fallback",async()=>{
    const a=fixture(),b=structuredClone(a);mode("off");const baseline=await handleTurn(a,{text},api,manual);mode("active");mockConfig();const remote=vi.fn(async()=>{throw Error("secret");});vi.stubGlobal("fetch",remote);const r=await handleTurn(b,{text},api,manual);expect(r.kind).toBe(baseline.kind);expect(r.text).toContain(baseline.text);expect(r.text).toContain("Native assistant response follows");expect(observation(r)?.reason).toBe("TRANSPORT; native fallback");expect(remote).toHaveBeenCalledTimes(1);expect(r.state).toEqual(baseline.state);expect(b.draft).toEqual(a.draft);expect(r).not.toHaveProperty("discovery");
  });
  it("generic unit-ambiguous question stays native",async()=>{
    mode("active");mockConfig();const remote=mockRemote();vi.stubGlobal("fetch",remote);const r=await handleTurn(fixture(),{text:"Which years have data for this?"},api,manual);expect(remote).not.toHaveBeenCalled();expect(r).not.toHaveProperty("discovery");expect(observation(r)).toBeUndefined();
  });
  it("previous discovery is not evidence for a new native scope",async()=>{
    mode("active");mockConfig();const remote=mockRemote();vi.stubGlobal("fetch",remote);const c=fixture();const r=await handleTurn(c,{text},api,manual);expect(r).toHaveProperty("discovery.status","ok");c.messages.push({id:"new",role:"assistant",text:r.text,reply:r});const next=await handleTurn(c,{text},api,manual);expect(remote).toHaveBeenCalledTimes(2);expect(next).not.toHaveProperty("discovery");
  });
  it.skipIf(process.env.IAM_DISCOVERY_ACTIVE_LIVE!=="1")("live Python + real handleTurn active with native fixture",async()=>{
    mode("active");vi.stubEnv("IAM_DISCOVERY_ACTIVE_BUDGET_MS","5000");const c=fixture(),before=structuredClone(c),native=nativeCalls();const r=await handleTurn(c,{text},native,manual);expect(r.kind).toBe("answer");expect(r).toHaveProperty("discovery.status","ok");expect(observation(r)?.choice).toBe("python-discovery");expect(native.rows).not.toHaveBeenCalled();expect(native.distinct).not.toHaveBeenCalled();expect(c).toEqual(before);console.log("PHASE4E-LIVE-ACTIVE",JSON.stringify(observation(r)));
  });
});
