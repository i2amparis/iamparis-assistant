import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createDiscoveryClient, DiscoveryClientError, maxResponseBytes } from "../apps/server/src/integrations/discovery-v1/client.ts";
import { parseRequest, parseResponse, parseCapabilities, parseError, ContractError } from "../apps/server/src/integrations/discovery-v1/schema.ts";
import type { DiscoveryRequest } from "../apps/server/src/integrations/discovery-v1/schema.ts";
const root=new URL("../docs/integration/discovery-v1/fixtures/",import.meta.url);
const fixture=(name:string)=>JSON.parse(readFileSync(new URL(name+".json",root),"utf8"));
const example=()=>fixture("model-discovery");
const env={IAM_HYBRID_DISCOVERY_ENABLED:"1",IAM_DISCOVERY_BASE_URL:"http://127.0.0.1:8000",IAM_DISCOVERY_API_KEY:"test-only",IAM_DISCOVERY_TIMEOUT_MS:"100"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json"}});
const mock=(fn:(url:RequestInfo|URL,init?:RequestInit)=>Response|Promise<Response>):typeof fetch=>async (url,init)=>fn(url,init);
const error=(code:string)=>(e:unknown)=>e instanceof DiscoveryClientError&&e.code===code;
for(const name of ["model-discovery","year-discovery-synthetic","no-data"]) test(`fixture ${name}`,()=>{const f=fixture(name);parseResponse(f.response,parseRequest(f.request));});
test("capabilities fixture",()=>{parseCapabilities(fixture("capabilities"));});
test("error fixture",()=>{parseError(fixture("error"),409,example().request.request_id);});
const invalidRequests: [string,(r:any)=>void][]=[
 ["target filter",r=>r.filters.modelName=["gcam"]],["missing study",r=>delete r.filters.workspace_code], ["session",r=>r.session_id="x"], ["missing years",r=>delete r.years], ["range inverted",r=>r.years={mode:"range",start:2050,end:2030}], ["unsorted years",r=>r.years.values=[2050,2030]], ["duplicate years",r=>r.years.values=[2030,2030]], ["boolean year",r=>r.years.values=[true]], ["year target with discrete",r=>r.target="year"], ["multiple studies",r=>r.filters.workspace_code=["world-headed","eu-headed"]], ["empty filter",r=>r.filters.scenario=[]], ["whitespace identifier",r=>r.filters.region=["EU\n"]], ["bad uuid",r=>r.request_id="not-uuid"], ["unknown filter",r=>r.filters.foo=["x"]]
];
for(const [name,mutate] of invalidRequests)test(`reject request: ${name}`,()=>{const r=example().request;mutate(r);assert.throws(()=>parseRequest(r),ContractError);});
const invalidResponses:[string,(r:any,s:any)=>void][]=[
 ["echo",(_r,s)=>s.filters.region=["World"]],["snapshot",(r)=>r.snapshot_id="00000000-0000-4000-8000-000000000003"],["duplicate option",(_r,s)=>s.options[1]=s.options[0]], ["wrong count",(_r,s)=>s.provenance.matched_series_count=3], ["no_data with options",(_r,s)=>s.status="no_data"], ["hidden rows",(_r,s)=>s.rows=[]], ["unsorted",(_r,s)=>s.options.reverse()], ["invalid timestamp",(_r,s)=>s.provenance.cache_timestamp="2026-02-31T12:00:00Z"], ["wrong digest",(_r,s)=>s.provenance.source_digest="a"], ["invalid status",(_r,s)=>s.status="maybe"], ["unsafe count",(_r,s)=>s.provenance.matched_series_count=2**53], ["wrong engine",(_r,s)=>s.engine="other"]
];
for(const [name,mutate] of invalidResponses)test(`reject response: ${name}`,()=>{const {request,response}=example();mutate(request,response);assert.throws(()=>parseResponse(response,request),ContractError);});
test("pin digest",()=>{const {request,response}=example();assert.throws(()=>parseResponse(response,request,"a".repeat(64)),ContractError);});
test("error status mismatch",()=>assert.throws(()=>parseError(fixture("error"),503,example().request.request_id),ContractError));
test("error request mismatch",()=>assert.throws(()=>parseError(fixture("error"),409,null),ContractError));
test("error retry policy",()=>assert.throws(()=>parseError({...fixture("error"),retryable:true},409,example().request.request_id),ContractError));
test("default disabled without config or transport",()=>assert.equal(createDiscoveryClient({},mock(()=>{throw Error("unexpected");})),null));
test("enabled requires key",()=>assert.throws(()=>createDiscoveryClient({...env,IAM_DISCOVERY_API_KEY:undefined}),error("CONFIGURATION")));
test("remote plain HTTP rejected",()=>assert.throws(()=>createDiscoveryClient({...env,IAM_DISCOVERY_BASE_URL:"http://example.com"}),error("CONFIGURATION")));
test("URL credentials rejected",()=>assert.throws(()=>createDiscoveryClient({...env,IAM_DISCOVERY_BASE_URL:"https://a:b@example.com"}),error("CONFIGURATION")));
test("authenticated capability GET",async()=>{const c=createDiscoveryClient(env,mock((url,init)=>{assert.equal(url,"http://127.0.0.1:8000/api/v1/capabilities");assert.equal(init?.method,"GET");assert.equal(new Headers(init?.headers).get("x-api-key"),"test-only");assert.equal(init?.redirect,"error");return json(fixture("capabilities"));}))!;await c.capabilities();});
test("exact POST, valid response",async()=>{const {request,response}=example();let calls=0;const c=createDiscoveryClient(env,mock((url,init)=>{calls++;assert.equal(url,"http://127.0.0.1:8000/api/v1/discovery");assert.equal(init?.method,"POST");assert.deepEqual(JSON.parse(String(init?.body)),request);return json(response);} ))!;assert.deepEqual(await c.discover(request),response);assert.equal(calls,1);});
test("no data is not an error",async()=>{const {request,response}=fixture("no-data");const c=createDiscoveryClient(env,mock(()=>json(response)))!;assert.equal((await c.discover(request)).status,"no_data");});
test("reject invalid request before network",async()=>{let calls=0;const c=createDiscoveryClient(env,mock(()=>{calls++;return json({});}))!;await assert.rejects(c.discover({} as DiscoveryRequest),error("INVALID_REQUEST"));assert.equal(calls,0);});
test("reject invalid response",async()=>{const c=createDiscoveryClient(env,mock(()=>json({})))!;await assert.rejects(c.discover(example().request),error("INVALID_RESPONSE"));});
test("typed error, no retry",async()=>{let calls=0;const c=createDiscoveryClient(env,mock(()=>{calls++;return json(fixture("error"),409);}))!;await assert.rejects(c.discover(example().request),error("SNAPSHOT_CHANGED"));assert.equal(calls,1);});
test("untrusted error text not exposed",async()=>{const c=createDiscoveryClient(env,mock(()=>json({...fixture("error"),message:"secret from upstream"},409)))!;await assert.rejects(c.discover(example().request),(e:unknown)=>error("SNAPSHOT_CHANGED")(e)&&!String(e).includes("secret"));});
test("non JSON response",async()=>{const c=createDiscoveryClient(env,mock(()=>new Response("html")))!;await assert.rejects(c.capabilities(),error("INVALID_RESPONSE"));});
test("bounded body",async()=>{const c=createDiscoveryClient(env,mock(()=>json("x".repeat(maxResponseBytes))))!;await assert.rejects(c.capabilities(),error("RESPONSE_TOO_LARGE"));});
test("transport error sanitized",async()=>{const c=createDiscoveryClient(env,mock(()=>{throw Error("secret");}))!;await assert.rejects(c.capabilities(),(e:unknown)=>error("TRANSPORT")(e)&&!String(e).includes("secret"));});
test("deadline no retry",async()=>{let calls=0;const c=createDiscoveryClient(env,mock((_url,init)=>{calls++;return new Promise((_res,rej)=>{const timer=setTimeout(()=>rej(Error("test timeout")),1000);init!.signal!.addEventListener("abort",()=>{clearTimeout(timer);rej(Error("abort"));},{once:true});});}))!;await assert.rejects(c.capabilities(),error("TIMEOUT"));assert.equal(calls,1);});
test("caller mutation cannot change request echo",async()=>{const {request,response}=example();const c=createDiscoveryClient(env,mock(async()=>{await Promise.resolve();return json(response);}))!;const p=c.discover(request);request.filters.region=["changed"];assert.deepEqual(await p,response);});
