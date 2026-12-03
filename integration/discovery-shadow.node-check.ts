import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { startDiscoveryShadow } from "../apps/server/src/integrations/discovery-v1/shadow.ts";
import type { DiscoveryRequest } from "../apps/server/src/integrations/discovery-v1/schema.ts";
const input={text:"Which years have data for this?"};
const env={IAM_HYBRID_DISCOVERY_ENABLED:"1",IAM_HYBRID_DISCOVERY_MODE:"shadow",IAM_DISCOVERY_SHADOW_ENABLED:"1",IAM_DISCOVERY_BASE_URL:"http://127.0.0.1:8000",IAM_DISCOVERY_API_KEY:"secret-local-key",IAM_DISCOVERY_SHADOW_BUDGET_MS:"400"};
const digest="a".repeat(64), snapshot="00000000-0000-4000-8000-000000000001";
const caps=JSON.parse(readFileSync(new URL("../docs/integration/discovery-v1/fixtures/capabilities.json",import.meta.url),"utf8"));
function fixture(){
  const filters={workspace_code:["world-headed"],variable:["Capacity|Electricity|Wind"],region:["EU"],modelName:["gcam"],scenario:["PR_Baseline"]};
  const draft={filters:structuredClone(filters),years:[] as string[],goal:"Explicit scope"};
  const row={workspace_code:"world-headed",variable:"Capacity|Electricity|Wind",region:"EU",modelName:"gcam",scenario:"PR_Baseline",unit:"GW",years:{"2030":0,"2050":20}};
  return {draft,pending:{kind:"review",token:"token"},messages:[{role:"assistant",reply:{kind:"result",token:"token",filters:structuredClone(filters),years:[],plan:{version:1,filters:structuredClone(filters),years:["2030","2050"],rows:[row]},state:{draft:structuredClone(draft),pending:{kind:"review"}}}}]};
}
const json=(x:unknown,status=200)=>new Response(JSON.stringify(x),{status,headers:{"Content-Type":"application/json"}});
function response(r:DiscoveryRequest){return {...r,engine:"iam-data-chatbot",status:"ok",options:[{value:"2030",label:"2030",series_count:1}],provenance:{snapshot_id:snapshot,cache_timestamp:"2026-12-02T13:59:24Z",source_digest:digest,matched_series_count:1}};}
function mock(change:(r:ReturnType<typeof response>)=>unknown=r=>r){
  const calls:{url:string,init?:RequestInit}[]=[];
  const transport:typeof fetch=async (url,init)=>{calls.push({url:String(url),init});return String(url).endsWith("/capabilities")?json({...caps,source_digest:digest}):json(change(response(JSON.parse(String(init?.body)))));};
  return {calls,transport};
}
for(const [name,patch] of [["off",{IAM_HYBRID_DISCOVERY_ENABLED:"0"}],["active",{IAM_HYBRID_DISCOVERY_MODE:"active"}],["no shadow opt-in",{IAM_DISCOVERY_SHADOW_ENABLED:"0"}]] as const) test(name,()=>{const m=mock();assert.equal(startDiscoveryShadow(fixture(),input,{...env,...patch},m.transport),undefined);assert.equal(m.calls.length,0);});
for(const [name,i] of [["numeric",{text:"Show numbers"}],["selection",{token:"t",option:"o"}],["constrained model",{text:"Which models provide this?"}],["chart context",{...input,context:{chart:{}}}]] as const) test(name,()=>{const m=mock();assert.equal(startDiscoveryShadow(fixture(),i,env,m.transport),undefined);assert.equal(m.calls.length,0);});
test("stale scope no call",()=>{const c=fixture(),m=mock();c.draft.filters.region=["IND"];assert.equal(startDiscoveryShadow(c,input,env,m.transport),undefined);assert.equal(m.calls.length,0);});
test("valid shadow handshake and exact request; no conversation mutation",async()=>{const c=fixture(),before=structuredClone(c),m=mock();const r=await startDiscoveryShadow(c,input,env,m.transport);assert.equal(r?.outcome,"accepted");assert.equal(r?.choice,"native");assert.match(r!.reason!,/status=ok; target=year; options=1; series=1/);assert.match(r!.reason!,/comparison=not_comparable/);assert.equal(m.calls.length,2);const req=JSON.parse(String(m.calls[1]!.init?.body));assert.deepEqual(req.filters,c.draft.filters);assert.deepEqual(req.years,{mode:"all"});assert.equal(req.snapshot_id,undefined);assert.equal(new Headers(m.calls[1]!.init?.headers).get("X-API-Key"),env.IAM_DISCOVERY_API_KEY);assert.deepEqual(c,before);assert.ok(!JSON.stringify(r).includes(env.IAM_DISCOVERY_API_KEY));});
test("no data distinct from failure",async()=>{const m=mock(r=>({...r,status:"no_data",options:[],provenance:{...r.provenance,matched_series_count:0}}));const r=await startDiscoveryShadow(fixture(),input,env,m.transport);assert.equal(r?.outcome,"accepted");assert.match(r!.reason!,/status=no_data/);});
test("digest mismatch",async()=>{const m=mock(r=>({...r,provenance:{...r.provenance,source_digest:"b".repeat(64)}}));assert.match((await startDiscoveryShadow(fixture(),input,env,m.transport))!.reason!,/^INVALID_RESPONSE/);});
test("correlation mismatch",async()=>{const m=mock(r=>({...r,request_id:snapshot}));assert.match((await startDiscoveryShadow(fixture(),input,env,m.transport))!.reason!,/^INVALID_RESPONSE/);});
test("bad capabilities stops before POST",async()=>{let calls=0;const r=await startDiscoveryShadow(fixture(),input,env,async()=>{calls++;return json({});});assert.equal(calls,1);assert.match(r!.reason!,/^INVALID_RESPONSE/);});
test("transport sanitized no retry",async()=>{let calls=0;const r=await startDiscoveryShadow(fixture(),input,env,async()=>{calls++;throw Error(env.IAM_DISCOVERY_API_KEY);});assert.equal(calls,1);assert.match(r!.reason!,/^TRANSPORT/);assert.ok(!JSON.stringify(r).includes(env.IAM_DISCOVERY_API_KEY));});
test("missing configuration no network",async()=>{const m=mock();const r=await startDiscoveryShadow(fixture(),input,{...env,IAM_DISCOVERY_API_KEY:""},m.transport);assert.match(r!.reason!,/^CONFIGURATION/);assert.equal(m.calls.length,0);});
test("invalid budget no network",async()=>{const m=mock();const r=await startDiscoveryShadow(fixture(),input,{...env,IAM_DISCOVERY_SHADOW_BUDGET_MS:"9999"},m.transport);assert.match(r!.reason!,/^CONFIGURATION/);assert.equal(m.calls.length,0);});
test("deadline and capacity bounded, no late POST",async()=>{let release!:()=>void,calls=0;const gate=new Promise<void>(r=>{release=r;});const transport:typeof fetch=async()=>{calls++;await gate;return json({...caps,source_digest:digest});};const e={...env,IAM_DISCOVERY_SHADOW_BUDGET_MS:"200"};const a=startDiscoveryShadow(fixture(),input,e,transport),b=startDiscoveryShadow(fixture(),input,e,transport);assert.match((await startDiscoveryShadow(fixture(),input,e,transport))!.reason!,/^CAPACITY/);try{const results=await Promise.all([a,b]);assert.ok(results.every(r=>r?.reason?.startsWith("TIMEOUT")));assert.equal(calls,2);}finally{release();await new Promise(r=>setTimeout(r,20));}assert.equal(calls,2);});
test("caller mutation cannot change outbound filters",async()=>{const c=fixture(),m=mock();const p=startDiscoveryShadow(c,input,env,m.transport);c.draft.filters.region=["IND"];await p;assert.deepEqual(JSON.parse(String(m.calls[1]!.init?.body)).filters.region,["EU"]);});
