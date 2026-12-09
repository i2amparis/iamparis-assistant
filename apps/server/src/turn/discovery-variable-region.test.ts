import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { handleTurn } from "./turn.ts";
import { targets, type DiscoveryRequest } from "../integrations/discovery-v1/schema.ts";
import type { Conversation, ResultRow } from "../shared/types.ts";
import { scientificRequest } from "./scientific-binding.ts";
const bytes=readFileSync(new URL("../../../../integration/benchmark/freeze-v2/candidates-v2.json",import.meta.url));
if(createHash("sha256").update(bytes).digest("hex")!=="7b372e81eeddc79a9c8f879c4e919bdab1812600824eb21a0beb50f4d56217e1")throw Error("Unexpected benchmark digest");
type Case={id:string;turns:string[];scope:Record<string,string[]>;expected:string[]};
const counts:Record<string,number>={"VARIABLE-04":808,"VARIABLE-07":168,"VARIABLE-09":76,"VARIABLE-11":336,"VARIABLE-12":72,"VARIABLE-13":52,"VARIABLE-15":28,"REGION-04":198,"REGION-07":198,"REGION-09":1,"REGION-11":13,"REGION-12":3,"REGION-13":9,"REGION-15":33,"CTX-11":65,"CTX-15":4};
function normalized(c:Case):Case {
  if(c.id!=="CTX-11"&&c.id!=="CTX-15")return c;
  const raw=c as unknown as {id:string;turns:string[];workspace_code:string;expected:{turns:{scope:Record<string,string>;options:string[]}[]}};
  const first=raw.expected.turns[0];return {id:raw.id,turns:raw.turns,scope:{workspace_code:[raw.workspace_code],...Object.fromEntries(Object.entries(first.scope).map(([k,v])=>[k,[v]]))},expected:first.options};
}
const cases:Case[]=JSON.parse(bytes.toString()).scenarios.filter((c:Case)=>Object.hasOwn(counts,c.id)).map(normalized);
if(cases.length!==16)throw Error("Missing candidate cases");
const digest="a".repeat(64), snapshot="00000000-0000-4000-8000-000000000001";
const caps={schema_version:"1.0",engine:"iam-data-chatbot",discovery:{targets:[...targets],max_options:500,year_modes:["all","discrete","range"],stateful:false},source_digest:digest};
const json=(value:unknown)=>new Response(JSON.stringify(value),{headers:{"Content-Type":"application/json"}});
function config(mock=true){vi.stubEnv("IAM_HYBRID_DISCOVERY_ENABLED","1");vi.stubEnv("IAM_HYBRID_DISCOVERY_MODE","active");vi.stubEnv("IAM_DISCOVERY_ACTIVE_ENABLED","1");vi.stubEnv("IAM_DISCOVERY_EXPLICIT_VARIABLE_REGION_ENABLED","1");vi.stubEnv("IAM_DISCOVERY_EXPLICIT_MODEL_SCENARIO_ENABLED","1");vi.stubEnv("IAM_DISCOVERY_ACTIVE_BUDGET_MS","5000");if(mock){vi.stubEnv("IAM_DISCOVERY_API_KEY","local-mock-key");vi.stubEnv("IAM_DISCOVERY_BASE_URL","http://127.0.0.1:8000");}}
function fresh():Conversation{return {id:"explicit",title:"test",messages:[]};}
const denied=()=>vi.fn(async():Promise<never>=>{throw Error("unexpected native execution");});
function check(r:Awaited<ReturnType<typeof handleTurn>>,s:Case){expect(r.kind).toBe("answer");const {year,...filters}=s.scope;expect(r).toHaveProperty("discovery.filters",filters);expect(r).toHaveProperty("discovery.years",year?{mode:"discrete",values:year.map(Number)}:{mode:"all"});expect(r).toHaveProperty("discovery.target",(s.id.startsWith("VARIABLE")||s.id==="CTX-11")?"variable":"region");expect(r).toHaveProperty("discovery.status","ok");expect(r.trace.some(t=>t.subject==="hybrid-discovery-active"&&t.choice==="python-discovery"&&t.outcome==="accepted")).toBe(true);for(const field of ["plan","options","token","actions"])expect(r).not.toHaveProperty(field);if(!("discovery" in r))throw Error("Missing structured discovery");const result=r.discovery as import("../integrations/discovery-v1/schema.ts").DiscoveryResponse;expect(result.options.map(o=>o.value).sort()).toEqual([...s.expected].sort());if(result.options.length>20)expect(r.text).toContain(`Showing the first 20 of ${result.options.length} options`);return result;}
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});
describe("Phase 4G.6e.5c explicit variable/region",()=>{
  for(const s of cases)it(`${s.id} full turn mock`,async()=>{
    config();const remote=vi.fn(async(url:string,init?:RequestInit)=>{if(String(url).endsWith("/capabilities"))return json(caps);const req=JSON.parse(String(init?.body)) as DiscoveryRequest;return json({...req,engine:"iam-data-chatbot",status:"ok",options:[...s.expected].sort((a,b)=>Buffer.compare(Buffer.from(a),Buffer.from(b))).map(value=>({value,label:value,series_count:1})),provenance:{snapshot_id:snapshot,cache_timestamp:null,source_digest:digest,matched_series_count:s.expected.length}});});vi.stubGlobal("fetch",remote);const c=fresh(),before=structuredClone(c),no=denied();const r=await handleTurn(c,{text:s.turns[0]},{distinct:no,rows:no,exactRows:no,models:no},no);check(r,s);expect(c).toEqual(before);expect(no).not.toHaveBeenCalled();expect(remote).toHaveBeenCalledTimes(2);
  });
  it("transient error fails closed at full turn",async()=>{config();const remote=vi.fn(async()=>{throw Error("private");});vi.stubGlobal("fetch",remote);const c=fresh(),before=structuredClone(c),no=denied();const r=await handleTurn(c,{text:cases[0].turns[0]},{distinct:no,rows:no,exactRows:no,models:no},no);expect(r.kind).toBe("error");expect(r).toHaveProperty("discovery_error.code","TRANSPORT");expect(r.text).toContain("No native fallback");expect(c).toEqual(before);expect(no).not.toHaveBeenCalled();expect(remote).toHaveBeenCalledTimes(1);});
  it("scientific calculation stays deterministic with all opt-ins",async()=>{config();const text="In workspace afolu, For model GCAM-PR 7.0, scenario Cons_All, variable Agricultural Demand, region Africa_Eastern, in source unit million t DM/yr: What is the value in 2005?";const req=scientificRequest(text)!;const row:ResultRow={...req.scope,years:{"2005":12}};const no=denied(),exactRows=vi.fn(async()=>[row]),remote=denied();vi.stubGlobal("fetch",remote);const c=fresh(),before=structuredClone(c);const r=await handleTurn(c,{text},{distinct:no,rows:no,models:no,exactRows},no);expect(r.kind).toBe("answer");expect(r.text).toContain("12 million t DM/yr");expect(r).not.toHaveProperty("discovery");expect(exactRows).toHaveBeenCalledTimes(1);expect(no).not.toHaveBeenCalled();expect(remote).not.toHaveBeenCalled();expect(c).toEqual(before);});
  it.skipIf(process.env.IAM_DISCOVERY_VARIABLE_REGION_LIVE!=="1")("real discovery requests through handleTurn (selected scope)",async()=>{
    config(false);
    const scope=process.env.IAM_DISCOVERY_VARIABLE_REGION_LIVE_SCOPE??"all";
    if(scope!=="all"&&scope!=="remaining-context")throw Error("Unknown live test scope");
    const selected=scope==="all"?cases:cases.filter(s=>s.id==="CTX-11"||s.id==="CTX-15");
    expect(selected.length).toBe(scope==="all"?16:2);
    console.log("PHASE4G6E5C-PLAN",JSON.stringify({scope,ids:selected.map(s=>s.id),minimum_gap_ms:5000}));
    const no=denied(),snapshots=new Set<string>(),digests=new Set<string>();
    for(const [index,s] of selected.entries()){
      if(index>0)await new Promise<void>(resolve=>setTimeout(resolve,5000));
      const c=fresh(),before=structuredClone(c);
      const r=await handleTurn(c,{text:s.turns[0]},{distinct:no,rows:no,exactRows:no,models:no},no);
      if(r.kind!=="answer"){
        const trace=r.trace.find(t=>t.subject==="hybrid-discovery-active");
        console.log("PHASE4G6E5C-FAIL",JSON.stringify({id:s.id,kind:r.kind,error:"discovery_error" in r?r.discovery_error:null,active_reason:trace?.reason??null}));
      }
      expect(r.kind,`Live discovery outcome for ${s.id}`).toBe("answer");
      const result=check(r,s);expect(result.provenance.matched_series_count).toBe(counts[s.id]);snapshots.add(result.provenance.snapshot_id);digests.add(result.provenance.source_digest);expect(c).toEqual(before);console.log("PHASE4G6E5C-LIVE",JSON.stringify({id:s.id,options:result.options,filters:result.filters,years:result.years,provenance:result.provenance,trace:r.trace.find(t=>t.subject==="hybrid-discovery-active"),official_scoring_allowed:false}));}expect(no).not.toHaveBeenCalled();expect(snapshots.size).toBe(1);expect(digests.size).toBe(1);
  },180000);
});
