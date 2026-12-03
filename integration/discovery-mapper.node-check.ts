import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mapDiscoveryReply, mapDiscoveryFailure, previewLimit } from "../apps/server/src/integrations/discovery-v1/mapper.ts";
import { createDiscoveryClient, DiscoveryClientError, type ClientFailure } from "../apps/server/src/integrations/discovery-v1/client.ts";
import { ContractError, type DiscoveryRequest, type DiscoveryResponse, type Target } from "../apps/server/src/integrations/discovery-v1/schema.ts";
import type { Reply } from "../apps/server/src/shared/types.ts";

const root = new URL("../docs/integration/discovery-v1/fixtures/", import.meta.url);
const fixture = (name: string): {request: DiscoveryRequest; response: DiscoveryResponse} =>
  JSON.parse(readFileSync(new URL(name + ".json", root), "utf8"));
const example = () => fixture("model-discovery");
function noActions(r: Reply) {
  for (const key of ["plan","actions","options","token","url","state","filters","years"])
    assert.equal(Object.hasOwn(r, key), false, key);
}
for (const name of ["model-discovery", "year-discovery-synthetic", "no-data"]) test(`map fixture: ${name}`, () => {
  const {request,response} = fixture(name);
  const r: Reply = mapDiscoveryReply(request,response);
  assert.equal(r.kind,"answer"); noActions(r);
  assert.deepEqual(mapDiscoveryReply(request,response).discovery,response);
  assert.equal(r.trace[0]?.outcome,"accepted");
});
test("raw model identity and friendly label separate", () => {
  const {request,response}=example(); const r=mapDiscoveryReply(request,response);
  assert.match(r.text,/"GCAM" \(source ID: "gcam"\): 1 series/);
  assert.match(r.text,/"TIAM_Grantham" \(source ID: "tiam"\)/);
  assert.equal(r.discovery.options[0]?.value,"gcam");
});
test("explicit scope, unit and discrete years", () => {
  const {request,response}=example(); const r=mapDiscoveryReply(request,response);
  for (const term of ["world-headed","Capacity|Electricity|Wind","EU","PR_Baseline","GW","2030, 2050"]) assert.ok(r.text.includes(term));
  assert.ok(!r.text.includes("2030 to 2050"));
});
test("inclusive range never rendered as discrete list", () => {
  const {request,response}=example(); request.years=response.years={mode:"range",start:2030,end:2050};
  assert.match(mapDiscoveryReply(request,response).text,/2030 to 2050 \(inclusive\)/);
});
test("all years and overlap disclosure", () => {
  const {request,response}=fixture("year-discovery-synthetic");const r=mapDiscoveryReply(request,response);
  assert.match(r.text,/all available years/);assert.match(r.text,/counts may overlap/);
});
test("no data is not zero or transport failure", () => {
  const {request,response}=fixture("no-data");const r=mapDiscoveryReply(request,response);
  assert.equal(r.kind,"answer");assert.match(r.text,/No matching/);assert.match(r.text,/does not mean.*zero/);
  assert.equal(Object.hasOwn(r,"discovery_error"),false);
});
test("counts explicitly not observations", () => {
  const {request,response}=example();const r=mapDiscoveryReply(request,response);
  assert.match(r.text,/Matched 2 distinct data series/);assert.match(r.text,/not measured or projected values/);
});
test("cache timestamp and provenance", () => {
  const {request,response}=example();const r=mapDiscoveryReply(request,response);
  assert.ok(r.text.includes(response.provenance.cache_timestamp!));
  assert.deepEqual(r.discovery.provenance,response.provenance);
});
test("null timestamp is not invented", () => {
  const {request,response}=example();response.provenance.cache_timestamp=null;
  assert.match(mapDiscoveryReply(request,response).text,/Cache timestamp: unavailable/);
});
test("metadata is independent of request and response", () => {
  const {request,response}=example();const r=mapDiscoveryReply(request,response);
  const old=structuredClone(r.discovery); response.options[0]!.value="changed"; request.filters.region![0]="changed";
  assert.deepEqual(r.discovery,old);r.discovery.filters.region![0]="other";assert.equal(response.filters.region![0],"EU");
});
test("mapper never mutates request or response", () => {
  const {request,response}=example();const old=JSON.stringify({request,response});mapDiscoveryReply(request,response);assert.equal(JSON.stringify({request,response}),old);
});
test("preview bounded and complete metadata retained", () => {
  const {request,response}=example();response.options=Array.from({length:500},(_,i)=>({value:`m${String(i).padStart(3,"0")}`,label:`m${String(i).padStart(3,"0")}`,series_count:1}));response.provenance.matched_series_count=500;
  const r=mapDiscoveryReply(request,response);assert.equal(r.discovery.options.length,500);assert.match(r.text,new RegExp(`Showing the first ${previewLimit} of 500`));assert.ok(r.text.includes('"m019"'));assert.ok(!r.text.includes('"m020"'));
});
test("exact preview limit no truncation claim", () => {
  const {request,response}=example();response.options=Array.from({length:previewLimit},(_,i)=>({value:`m${String(i).padStart(3,"0")}`,label:`m${String(i).padStart(3,"0")}`,series_count:1}));response.provenance.matched_series_count=previewLimit;
  assert.ok(!mapDiscoveryReply(request,response).text.includes("Showing the first"));
});
test("duplicate display names retain distinct raw identities", () => {
  const {request,response}=example();response.options[1]!.label=response.options[0]!.label;
  const r=mapDiscoveryReply(request,response);assert.match(r.text,/source ID: "gcam"/);assert.match(r.text,/source ID: "tiam"/);
});
test("bidi control escaped only in display", () => {
  const {request,response}=example();response.options[0]!.label="GCAM\u202eX";const r=mapDiscoveryReply(request,response);
  assert.ok(!r.text.includes("\u202e"));assert.ok(r.text.includes("\\u{202e}"));assert.equal(r.discovery.options[0]!.label,response.options[0]!.label);
});
for(const target of ["workspace_code","variable","region","modelName","scenario","year"] as Target[]) test(`maps target ${target}`,()=>{
  const {request,response}=example();request.target=response.target=target;delete request.filters[target as keyof typeof request.filters];delete response.filters[target as keyof typeof response.filters];
  if(target==="year"){request.years=response.years={mode:"all"};response.options=[{value:"2050",label:"2050",series_count:1}];}else response.options=[{value:"raw",label:"Display",series_count:1}];response.provenance.matched_series_count=1;
  assert.equal(mapDiscoveryReply(request,response).discovery.target,target);
});
const invalid:[string,(r:DiscoveryRequest,s:DiscoveryResponse)=>void][]=[
  ["scope mismatch",(_r,s)=>s.filters.region=["World"]],
  ["request ID mismatch",(_r,s)=>s.request_id="00000000-0000-4000-8000-000000000003"],
  ["snapshot mismatch",r=>r.snapshot_id="00000000-0000-4000-8000-000000000003"],
  ["counts mismatch",(_r,s)=>s.provenance.matched_series_count=3],
  ["duplicate option",(_r,s)=>s.options[1]=s.options[0]!],
  ["hidden numerical rows",(_r,s)=>Object.assign(s,{rows:[]})],
  ["no-data with options",(_r,s)=>s.status="no_data"],
];
for(const [name,mutate] of invalid)test(`reject mapping: ${name}`,()=>{const {request,response}=example();mutate(request,response);assert.throws(()=>mapDiscoveryReply(request,response),ContractError);});
test("expected source digest enforced",()=>{const {request,response}=example();assert.throws(()=>mapDiscoveryReply(request,response,"a".repeat(64)),ContractError);assert.doesNotThrow(()=>mapDiscoveryReply(request,response,response.provenance.source_digest));});
const codes: ClientFailure[]=["INVALID_REQUEST","UNAUTHENTICATED","SNAPSHOT_CHANGED","SCOPE_TOO_BROAD","RATE_LIMITED","INTERNAL_ERROR","SOURCE_CONFLICT","NOT_READY","DEADLINE_EXCEEDED","DISABLED","CONFIGURATION","TRANSPORT","TIMEOUT","INVALID_RESPONSE","RESPONSE_TOO_LARGE"];
for(const code of codes)test(`safe error ${code}`,()=>{const e=new DiscoveryClientError(code,true);e.message="SECRET http://private.example/internal";const r=mapDiscoveryFailure(e);assert.equal(r.kind,"error");assert.equal(r.discovery_error.code,code);assert.equal(r.discovery_error.retryable,["RATE_LIMITED","NOT_READY","DEADLINE_EXCEEDED"].includes(code));assert.ok(!JSON.stringify(r).includes("SECRET"));assert.equal(Object.hasOwn(r,"discovery"),false);noActions(r);});
test("unknown failure sanitized",()=>{const r=mapDiscoveryFailure(new Error("secret"));assert.equal(r.discovery_error.code,"INTERNAL_ERROR");assert.ok(!JSON.stringify(r).includes("secret"));});
test("contract failure mapped distinctly",()=>assert.equal(mapDiscoveryFailure(new ContractError()).discovery_error.code,"INVALID_RESPONSE"));
test("retryable code respects false envelope",()=>assert.equal(mapDiscoveryFailure(new DiscoveryClientError("NOT_READY",false)).discovery_error.retryable,false));
test("unknown injected error code not surfaced",()=>{const e=new DiscoveryClientError("secret" as ClientFailure);assert.equal(mapDiscoveryFailure(e).discovery_error.code,"INTERNAL_ERROR");});
test("mock SDK to mapper integration",async()=>{
  const {request,response}=example();let calls=0;
  const client=createDiscoveryClient({IAM_HYBRID_DISCOVERY_ENABLED:"1",IAM_DISCOVERY_BASE_URL:"http://127.0.0.1:8000",IAM_DISCOVERY_API_KEY:"test-only"},async()=>{calls++;return new Response(JSON.stringify(response),{headers:{"Content-Type":"application/json"}});})!;
  const r=mapDiscoveryReply(request,await client.discover(request));assert.equal(calls,1);assert.deepEqual(r.discovery,response);noActions(r);
});
