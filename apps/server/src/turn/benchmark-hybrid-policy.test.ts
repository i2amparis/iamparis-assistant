/** Controlled policy checks, not scientific scoring. Install next to turn.ts. */
import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { handleTurn } from "./turn.ts";
import { targets } from "../integrations/discovery-v1/schema.ts";
import { buildPlan } from "./analysis.ts";
import type { Conversation, Draft, ResultRow } from "../shared/types.ts";
import type { Results } from "../tools/results.ts";
import type { Choose } from "../jev/client.ts";

const raw = readFileSync("integration/benchmark/freeze-v2/candidates-v2.json");
if (createHash("sha256").update(raw).digest("hex") !== "7b372e81eeddc79a9c8f879c4e919bdab1812600824eb21a0beb50f4d56217e1") throw Error("frozen dataset mismatch");
const dataset = JSON.parse(raw.toString());
const text = "Which years are available for this across all source units?";
const row: ResultRow = { workspace_code:"afolu", variable:"Agricultural Demand", region:"Africa_Eastern", modelName:"GCAM-PR 7.0", scenario:"Cons_All", unit:"million t DM/yr", years:{"2005":1,"2050":2} };
const scope = {workspace_code:[row.workspace_code!],variable:[row.variable],region:[row.region],modelName:[row.modelName],scenario:[row.scenario]};
const api: Results = { async distinct(dimension){ return [row[dimension]!]; }, async rows(){ return [structuredClone(row)]; } };
const manual: Choose = async questions=>Object.fromEntries(Object.entries(questions).map(([k,q])=>[k,{question:q.question,options:q.options,probabilities:{},ms:0,source:"jev",error:"not configured"}]));
function fixture(): Conversation {
  const draft: Draft={filters:structuredClone(scope),years:[],goal:"Explicit scope"};
  const pending={kind:"review" as const,token:"review-token",options:[]};
  const plan=buildPlan(draft,[row]);
  return {id:"c",title:"Controlled benchmark fixture",draft,pending,messages:[{id:"m",role:"assistant",text:"Result",reply:{kind:"result",text:"Result",trace:[],token:pending.token,filters:structuredClone(draft.filters),years:[],plan,state:{draft:structuredClone(draft),pending:{kind:"review"}}}}]};
}
const nativeCalls=()=>({distinct:vi.fn(api.distinct),rows:vi.fn(api.rows)});
const observation=(r: Awaited<ReturnType<typeof handleTurn>>)=>r.trace.find(x=>x.subject==="hybrid-discovery-active");
const digest="a".repeat(64), snapshot="00000000-0000-4000-8000-000000000001";
const json=(x:unknown,status=200)=>new Response(JSON.stringify(x),{status,headers:{"Content-Type":"application/json"}});
function mode(m:string,live=false){
  vi.stubEnv("IAM_HYBRID_DISCOVERY_ENABLED",m==="off"?"0":"1");
  vi.stubEnv("IAM_HYBRID_DISCOVERY_MODE",m);
  vi.stubEnv("IAM_DISCOVERY_ACTIVE_ENABLED","1");
  vi.stubEnv("IAM_DISCOVERY_SHADOW_ENABLED","0");
  vi.stubEnv("IAM_DISCOVERY_ACTIVE_BUDGET_MS",live?"5000":"600");
  // Live runs use the configured endpoint and key (any port); only mocked runs pin a fixed origin.
  if(!live){vi.stubEnv("IAM_DISCOVERY_BASE_URL","http://127.0.0.1:8000");vi.stubEnv("IAM_DISCOVERY_API_KEY","local-mock-key");}
}
function mockRemote(fault:string){return vi.fn(async (url:string,init?:RequestInit)=>{
  const isCaps=String(url).endsWith("/capabilities");
  if(isCaps){
    if(fault==="connection_refused"||fault==="transport_reset")throw new Error(fault==="connection_refused"?"ECONNREFUSED":"ECONNRESET");
    if(fault==="timeout")return await new Promise<Response>((_,reject)=>{const signal=init?.signal;if(!signal)throw Error("missing signal");if(signal.aborted)reject(new Error("aborted"));else signal.addEventListener("abort",()=>reject(new Error("aborted")),{once:true});});
    return json({schema_version:"1.0",engine:"iam-data-chatbot",discovery:{targets:[...targets],max_options:500,year_modes:["all","discrete","range"],stateful:false},source_digest:digest});
  }
  if(!String(url).endsWith("/discovery"))throw Error("unexpected path");
  const request=JSON.parse(String(init?.body));
  if(fault==="not_ready"||fault==="rate_limited")return json({schema_version:"1.0",request_id:request.request_id,code:fault==="not_ready"?"NOT_READY":"RATE_LIMITED",message:"synthetic private error",retryable:true},fault==="not_ready"?503:429);
  if(fault==="malformed")return new Response("not JSON",{headers:{"Content-Type":"application/json"}});
  const empty=fault==="no_data";
  return json({...request,filters:fault==="scope"?{...request.filters,region:["WRONG"]}:request.filters,engine:"iam-data-chatbot",status:empty?"no_data":"ok",options:empty?[]:[{value:"2005",label:"2005",series_count:1},{value:"2050",label:"2050",series_count:1}],provenance:{snapshot_id:snapshot,cache_timestamp:null,source_digest:fault==="fingerprint"?"b".repeat(64):digest,matched_series_count:empty?0:1}});
});}
function checkCase(id:string){const c=dataset.scenarios.find((s:{id:string})=>s.id===id);expect(c.track).toBe("hybrid_only");expect(c.execution_plan.setup.scope).toEqual(scope);expect(c.turns[0]).toBe(text);return c;}
function report(id:string,code:string,calls:number){console.log("PHASE4G4-POLICY",JSON.stringify({id,code,calls,mode:"controlled",official_scoring_allowed:false}));}
async function healthy(fault="healthy"){
  const c=fixture(),before=structuredClone(c),native=nativeCalls(),classifier=vi.fn(manual),remote=mockRemote(fault);
  mode("active");vi.stubGlobal("fetch",remote);const r=await handleTurn(c,{text},native,classifier);
  expect(r).toHaveProperty("discovery.status",fault==="no_data"?"no_data":"ok");expect(observation(r)?.choice).toBe("python-discovery");expect(observation(r)?.outcome).toBe("accepted");expect(remote).toHaveBeenCalledTimes(2);
  expect(native.rows).not.toHaveBeenCalled();expect(native.distinct).not.toHaveBeenCalled();expect(classifier).not.toHaveBeenCalled();expect(c).toEqual(before);
  const request=JSON.parse(String(remote.mock.calls[1]?.[1]?.body));expect(request.filters).toEqual(scope);expect(request.years).toEqual({mode:"all"});expect(request.filters.unit).toBeUndefined();
  return r;
}
async function fallback(fault:string,code:string,calls:number){
  const a=fixture(),b=structuredClone(a);mode("off");const baseline=await handleTurn(a,{text},api,manual);
  mode("active");const remote=mockRemote(fault);vi.stubGlobal("fetch",remote);const r=await handleTurn(b,{text},api,manual);
  expect(r.kind).toBe(baseline.kind);expect(r.text).toContain(baseline.text);expect(r.text).toContain("Native assistant response follows");expect(observation(r)?.choice).toBe("native");expect(observation(r)?.reason).toBe(`${code}; native fallback`);expect(remote).toHaveBeenCalledTimes(calls);expect(r.state).toEqual(baseline.state);expect(b.draft).toEqual(a.draft);expect(r).not.toHaveProperty("discovery");expect(JSON.stringify(r)).not.toContain("synthetic private error");
}
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});
describe("Phase 4G.4 controlled hybrid benchmark policy",()=>{
  it("healthy controlled setup",async()=>{await healthy();report("CONTROL-MOCK","ok",2);});
  for(const [id,fault,code,calls] of [["FBK-01","connection_refused","TRANSPORT",1],["FBK-02","timeout","TIMEOUT",1],["FBK-03","transport_reset","TRANSPORT",1],["FBK-04","not_ready","NOT_READY",2],["FBK-05","rate_limited","RATE_LIMITED",2]] as const)it(id,async()=>{expect(checkCase(id).execution_plan.expected_code_or_status).toBe(code);await fallback(fault,code,calls);report(id,code,calls);});
  for(const [id,fault] of [["FBK-06","fingerprint"],["FBK-07","malformed"],["FBK-08","scope"]] as const)it(id,async()=>{
    expect(checkCase(id).execution_plan.expected_code_or_status).toBe("INVALID_RESPONSE");mode("active");const c=fixture(),before=structuredClone(c),native=nativeCalls(),classifier=vi.fn(manual),remote=mockRemote(fault);vi.stubGlobal("fetch",remote);const r=await handleTurn(c,{text},native,classifier);
    expect(r.kind).toBe("error");expect(r).toHaveProperty("discovery_error.code","INVALID_RESPONSE");expect(observation(r)?.reason).toBe("INVALID_RESPONSE; failed closed");expect(r).not.toHaveProperty("discovery");expect(remote).toHaveBeenCalledTimes(2);expect(native.rows).not.toHaveBeenCalled();expect(native.distinct).not.toHaveBeenCalled();expect(classifier).not.toHaveBeenCalled();expect(c).toEqual(before);report(id,"INVALID_RESPONSE",2);
  });
  it("FBK-09",async()=>{checkCase("FBK-09");const r=await healthy("no_data");expect(r).toHaveProperty("discovery.options",[]);expect(r).toHaveProperty("discovery.provenance.matched_series_count",0);report("FBK-09","no_data",2);});
  it("FBK-10",async()=>{const c=checkCase("FBK-10");expect(c.turns).toEqual([text,text]);await fallback("connection_refused","TRANSPORT",1);vi.unstubAllGlobals();await healthy();report("FBK-10","TRANSPORT_then_ok_fresh_verified_fixture",3);});
  it.skipIf(process.env.IAM_DISCOVERY_ACTIVE_LIVE!=="1")("healthy live Python discovery with controlled native result",async()=>{
    expect(process.env.IAM_DISCOVERY_API_KEY).toBeTruthy();mode("active",true);const c=fixture(),before=structuredClone(c),native=nativeCalls(),classifier=vi.fn(manual);const r=await handleTurn(c,{text},native,classifier);
    expect(r).toHaveProperty("discovery.status","ok");expect(r).toHaveProperty("discovery.filters",scope);expect(r).toHaveProperty("discovery.years",{mode:"all"});expect(observation(r)?.choice).toBe("python-discovery");expect(observation(r)?.outcome).toBe("accepted");expect(native.rows).not.toHaveBeenCalled();expect(native.distinct).not.toHaveBeenCalled();expect(classifier).not.toHaveBeenCalled();expect(c).toEqual(before);
    const result=r.discovery;if(r.kind!=="answer"||!result)throw Error("expected validated discovery answer");console.log("PHASE4G4-HEALTHY-LIVE",JSON.stringify({scope:result.filters,options:result.options,provenance:result.provenance,trace:observation(r),controlled_native_fixture:true,official_scoring_allowed:false}));
  },10000);
});
