import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import { explicitVariableRegion } from "../apps/server/src/integrations/discovery-v1/explicit-variable-region.ts";
import { executeActiveDiscovery } from "../apps/server/src/integrations/discovery-v1/active.ts";
import { targets, type DiscoveryRequest } from "../apps/server/src/integrations/discovery-v1/schema.ts";
const bytes=readFileSync(new URL("./benchmark/freeze-v2/candidates-v2.json",import.meta.url));
assert.equal(createHash("sha256").update(bytes).digest("hex"),"7b372e81eeddc79a9c8f879c4e919bdab1812600824eb21a0beb50f4d56217e1");
type Case={id:string;turns:string[];scope:Record<string,string[]>;expected:string[]};
function normalized(c:Case):Case {
  if(c.id!=="CTX-11"&&c.id!=="CTX-15")return c;
  const raw=c as unknown as {id:string;turns:string[];workspace_code:string;expected:{turns:{scope:Record<string,string>;options:string[]}[]}};
  const first=raw.expected.turns[0];return {id:raw.id,turns:raw.turns,scope:{workspace_code:[raw.workspace_code],...Object.fromEntries(Object.entries(first.scope).map(([k,v])=>[k,[v]]))},expected:first.options};
}
const cases:Case[]=JSON.parse(bytes.toString()).scenarios.map(normalized);
const ids=["VARIABLE-04","VARIABLE-07","VARIABLE-09","VARIABLE-11","VARIABLE-12","VARIABLE-13","VARIABLE-15","REGION-04","REGION-07","REGION-09","REGION-11","REGION-12","REGION-13","REGION-15","CTX-11","CTX-15"];
const positives=cases.filter(c=>ids.includes(c.id));
const input={text:positives.find(s=>s.id==="VARIABLE-07")!.turns[0]};
const c={id:"c",title:"test",messages:[]};
const env={IAM_HYBRID_DISCOVERY_ENABLED:"1",IAM_HYBRID_DISCOVERY_MODE:"active",IAM_DISCOVERY_ACTIVE_ENABLED:"1",IAM_DISCOVERY_EXPLICIT_VARIABLE_REGION_ENABLED:"1",IAM_DISCOVERY_BASE_URL:"http://127.0.0.1:8000",IAM_DISCOVERY_API_KEY:"test-local-key",IAM_DISCOVERY_ACTIVE_BUDGET_MS:"400"};
const digest="a".repeat(64), snapshot="00000000-0000-4000-8000-000000000001";
const caps={schema_version:"1.0",engine:"iam-data-chatbot",discovery:{targets:[...targets],max_options:500,year_modes:["all","discrete","range"],stateful:false},source_digest:digest};
const json=(value:unknown,status=200)=>new Response(JSON.stringify(value),{status,headers:{"Content-Type":"application/json"}});
function payload(req:DiscoveryRequest, values:string[]=["M1"]){return {...req,engine:"iam-data-chatbot",status:values.length?"ok":"no_data",options:values.map(value=>({value,label:value,series_count:1})),provenance:{snapshot_id:snapshot,cache_timestamp:null,source_digest:digest,matched_series_count:values.length}};}
function mock(change:(req:DiscoveryRequest)=>Response=req=>json(payload(req))){const calls:DiscoveryRequest[]=[];let total=0;const transport:typeof fetch=async (url,init)=>{total++;if(String(url).endsWith("/capabilities"))return json(caps);const req=JSON.parse(String(init?.body)) as DiscoveryRequest;calls.push(req);return change(req);};return {transport,calls,total:()=>total};}
for(const s of positives) test(`${s.id} exact request and mock reply`,async()=>{
  const q={text:s.turns[0]},req=explicitVariableRegion(c,q,randomUUID());assert.ok(req);
  const {year,...filters}=s.scope;assert.deepEqual(req.filters,filters);assert.deepEqual(req.years,year?{mode:"discrete",values:year.map(Number)}:{mode:"all"});assert.equal(req.target,(s.id.startsWith("VARIABLE")||s.id==="CTX-11")?"variable":"region");
  const m=mock(r=>json(payload(r,[...s.expected].sort((a,b)=>Buffer.compare(Buffer.from(a),Buffer.from(b))))));const conv=structuredClone(c),before=structuredClone(conv);
  const out=await executeActiveDiscovery(conv,q,env,m.transport);assert.equal(out?.kind,"reply");if(out?.kind!=="reply"||out.reply.kind!=="answer"||!out.reply.discovery)throw Error("missing reply");assert.deepEqual(out.reply.discovery.options.map(o=>o.value).sort(),[...s.expected].sort());assert.equal(m.total(),2);assert.deepEqual(m.calls[0].filters,filters);assert.deepEqual(conv,before);assert.ok(out.reply.trace.some(t=>t.reason?.includes(`target=${req.target}`)));for(const k of ["plan","options","token","actions"])assert.ok(!Object.hasOwn(out.reply,k));
});
test("entire frozen prompt inventory: exactly sixteen eligible",()=>{const found:string[]=[];let turns=0;for(const s of cases)for(const text of s.turns){turns++;if(explicitVariableRegion(c,{text},randomUUID()))found.push(s.id);}assert.deepEqual(found.sort(),[...ids].sort());console.log("EXPLICIT REPLAY",JSON.stringify({turns,eligible:found.length,not_intercepted:turns-found.length,ids:found}));});
for(const text of [input.text.replace("across all source units ",""),input.text.replace(", region Africa_Eastern",""),input.text.replace("region Africa_Eastern","region Africa_Eastern, region Africa_Northern"),input.text.replace("region Africa_Eastern","region Africa_Eastern, variable Agricultural Demand"),input.text.replace("region Africa_Eastern","region Africa_Eastern, year 1800"),input.text.replace("region Africa_Eastern","region Africa_Eastern, year 2030, year 2050"),input.text.replace("region Africa_Eastern","region Africa_Eastern, unit EJ/y"),input.text.replace("region Africa_Eastern","region Africa_Eastern and show values"),input.text+" Show values",input.text.replace("Africa_Eastern","Africa_\nEastern"),"Which variables provide this?",input.text.replace("variables","models"),"In workspace afolu, Which regions are available across all source units for model GCAM-PR 7.0?","In workspace afolu, Which regions are available across all source units for variable Agricultural Demand, region Africa_Eastern?"]) test(`reject ${text}`,async()=>{const m=mock();assert.equal(await executeActiveDiscovery(c,{text},env,m.transport),undefined);assert.equal(m.total(),0);});
for(const [name,conv,inp] of [["pending",{...c,pending:{kind:"review"}},input],["brief",{...c,brief:{}},input],["finder",{...c,finder:{}},input],["chart",c,{...input,context:{chart:{}}}],["selection",c,{...input,token:"a",option:"b"}]] as const)test(name,async()=>{const m=mock();assert.equal(await executeActiveDiscovery(conv,inp,env,m.transport),undefined);assert.equal(m.total(),0);});
for(const patch of [{IAM_DISCOVERY_EXPLICIT_VARIABLE_REGION_ENABLED:"0"},{IAM_HYBRID_DISCOVERY_ENABLED:"0"},{IAM_HYBRID_DISCOVERY_MODE:"shadow"},{IAM_DISCOVERY_ACTIVE_ENABLED:"0"}])test(`disabled ${JSON.stringify(patch)}`,async()=>{const m=mock();assert.equal(await executeActiveDiscovery(c,input,{...env,...patch},m.transport),undefined);assert.equal(m.total(),0);});
test("raw identifiers preserved including case, apostrophe and interior spaces",()=>{const q=explicitVariableRegion(c,{text:"In workspace buildings-transf, Which regions are available across all source units for model PRIMES-Buildings, variable 'Economy|Residential & Commercial|Number  of buildings?"},randomUUID());assert.equal(q?.filters.variable?.[0],"'Economy|Residential & Commercial|Number  of buildings");});
test("no_data is authoritative",async()=>{const m=mock(r=>json(payload(r,[])));const out=await executeActiveDiscovery(c,input,env,m.transport);assert.equal(out?.kind,"reply");if(out?.kind!=="reply"||out.reply.kind!=="answer"||!out.reply.discovery)throw Error("missing reply");assert.equal(out.reply.discovery.status,"no_data");assert.equal(m.total(),2);});
for(const [code,status,retryable] of [["UNAUTHENTICATED",401,false],["SOURCE_CONFLICT",503,false],["SNAPSHOT_CHANGED",409,false],["RATE_LIMITED",429,true],["NOT_READY",503,true],["DEADLINE_EXCEEDED",504,true],["SCOPE_TOO_BROAD",422,false]] as const)test(`${code} closed, no native fallback`,async()=>{const m=mock(r=>json({schema_version:"1.0",request_id:r.request_id,code,message:"private error",retryable},status));const out=await executeActiveDiscovery(c,input,env,m.transport);assert.equal(out?.kind,"reply");if(out?.kind!=="reply"||!("discovery_error" in out.reply))throw Error("missing error");assert.equal(out.reply.discovery_error.code,code);assert.match(out.reply.text,/No native fallback/);assert.equal(m.total(),2);assert.ok(!JSON.stringify(out).includes("private error"));});
test("transport failure sanitized and not retried",async()=>{let calls=0;const out=await executeActiveDiscovery(c,input,env,async()=>{calls++;throw Error(env.IAM_DISCOVERY_API_KEY);});assert.equal(calls,1);assert.equal(out?.kind,"reply");if(out?.kind!=="reply"||!("discovery_error" in out.reply))throw Error("missing error");assert.equal(out.reply.discovery_error.code,"TRANSPORT");assert.ok(!JSON.stringify(out).includes(env.IAM_DISCOVERY_API_KEY));});
for(const change of [(r:DiscoveryRequest)=>({...payload(r),filters:{...r.filters,region:["OTHER"]}}),(r:DiscoveryRequest)=>({...payload(r),provenance:{...payload(r).provenance,source_digest:"b".repeat(64)}})])test("invalid echo/digest fails closed",async()=>{const m=mock(r=>json(change(r)));const out=await executeActiveDiscovery(c,input,env,m.transport);assert.equal(out?.kind,"reply");if(out?.kind!=="reply"||!("discovery_error" in out.reply))throw Error("missing error");assert.equal(out.reply.discovery_error.code,"INVALID_RESPONSE");});
test("capacity and deadline fail closed with no late POST",async()=>{let calls=0, release!:()=>void;const gate=new Promise<void>(r=>release=r);const fetcher:typeof fetch=async()=>{calls++;await gate;return json(caps);};const e={...env,IAM_DISCOVERY_ACTIVE_BUDGET_MS:"200"};const a=executeActiveDiscovery(c,input,e,fetcher),b=executeActiveDiscovery(c,input,e,fetcher);try{const third=await executeActiveDiscovery(c,input,e,fetcher);assert.equal(third?.kind,"reply");if(third?.kind!=="reply"||!("discovery_error" in third.reply))throw Error("missing error");assert.equal(third.reply.discovery_error.code,"RATE_LIMITED");for(const out of await Promise.all([a,b])){assert.equal(out?.kind,"reply");if(out?.kind!=="reply"||!("discovery_error" in out.reply))throw Error("missing error");assert.equal(out.reply.discovery_error.code,"TIMEOUT");}assert.equal(calls,2);}finally{release();await new Promise(r=>setTimeout(r,20));}assert.equal(calls,2);});

test("independent opt-ins and combined routing",async()=>{
  const model=cases.find(s=>s.id==="MODEL-09")!;
  const both={...env,IAM_DISCOVERY_EXPLICIT_MODEL_SCENARIO_ENABLED:"1"};
  const m=mock();assert.equal(await executeActiveDiscovery(c,{text:model.turns[0]},env,m.transport),undefined);assert.equal(m.total(),0);
  for(const [text,target,e] of [[model.turns[0],"modelName",both],[input.text,"variable",both],[model.turns[0],"modelName",{...both,IAM_DISCOVERY_EXPLICIT_VARIABLE_REGION_ENABLED:"0"}]] as const){
    const t=mock();const r=await executeActiveDiscovery(c,{text},e,t.transport);assert.equal(r?.kind,"reply");assert.equal(t.calls[0].target,target);assert.equal(t.total(),2);
  }
  const found=[];for(const s of cases)for(const text of s.turns){const t=mock();const r=await executeActiveDiscovery(c,{text},both,t.transport);if(r)found.push(s.id);}
  assert.deepEqual(found.sort(),[...ids,"MODEL-09","MODEL-12","MODEL-15","SCENARIO-09","SCENARIO-12","SCENARIO-15"].sort());
});
test("large result retains complete structured options with honest text preview",async()=>{
  const s=positives.find(c=>c.id==="VARIABLE-04")!;
  const m=mock(r=>json(payload(r,[...s.expected].sort((a,b)=>Buffer.compare(Buffer.from(a),Buffer.from(b))))));
  const out=await executeActiveDiscovery(c,{text:s.turns[0]},env,m.transport);
  if(out?.kind!=="reply"||out.reply.kind!=="answer"||!out.reply.discovery)throw Error("missing reply");
  assert.equal(out.reply.discovery.options.length,101);assert.match(out.reply.text,/Showing the first 20 of 101 options/);
});

test("context first turns are explicit but follow-ups are not delegated or inherited",async()=>{
  for(const id of ["CTX-11","CTX-15"]){const s=cases.find(c=>c.id===id)!;const conv=structuredClone(c),before=structuredClone(conv);const m=mock(r=>json(payload(r,[...s.expected].sort((a,b)=>Buffer.compare(Buffer.from(a),Buffer.from(b))))));const r=await executeActiveDiscovery(conv,{text:s.turns[0]},env,m.transport);assert.equal(r?.kind,"reply");assert.deepEqual(conv,before);const t=mock();assert.equal(await executeActiveDiscovery(conv,{text:s.turns[1]},env,t.transport),undefined);assert.equal(t.total(),0);}
});
