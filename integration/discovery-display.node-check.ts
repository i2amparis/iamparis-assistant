import { test } from "node:test";
import assert from "node:assert/strict";
import { displayIdentifier, searchDiscoveryOptions } from "../apps/web/src/components/discovery-display.ts";
import { mapDiscoveryReply } from "../apps/server/src/integrations/discovery-v1/mapper.ts";
import type { DiscoveryRequest } from "../apps/server/src/integrations/discovery-v1/schema.ts";
const request: DiscoveryRequest = {schema_version:"1.0",request_id:"00000000-0000-4000-8000-000000000001",target:"variable",filters:{workspace_code:["afolu"],region:["Africa_Eastern"]},years:{mode:"all"}};
const options = Array.from({length:500},(_,i)=>({value:`v${String(i).padStart(3,"0")}`,label:`Variable ${String(i).padStart(3,"0")}`,series_count:1}));
const payload = { ...request, engine:"iam-data-chatbot", status:"ok", options, provenance:{snapshot_id:"00000000-0000-4000-8000-000000000002",cache_timestamp:null,source_digest:"a".repeat(64),matched_series_count:500}};
test("500 options: bounded text, complete structured result and honest preview",()=>{
  const r=mapDiscoveryReply(request,payload);assert.equal(r.discovery.options.length,500);assert.match(r.text,/Showing the first 20 of 500 options/);assert.match(r.text,/complete list is included in the structured discovery result/);assert.ok(!r.text.includes('Variable 499'));assert.deepEqual(r.discovery.options,options);assert.equal(Object.hasOwn(r,"options"),false);assert.equal(Object.hasOwn(r,"token"),false);
});
test("blank query returns every option in raw order, without mutation",()=>{const before=structuredClone(options);assert.deepEqual(searchDiscoveryOptions(options,"  "),options);assert.deepEqual(options,before);});
test("search finds label beyond text preview",()=>assert.deepEqual(searchDiscoveryOptions(options,"VARIABLE 499"),[options[499]]));
test("search finds exact raw ID beyond preview",()=>assert.deepEqual(searchDiscoveryOptions(options," V099 "),[options[99]]));
test("search is literal and unmatched search remains empty",()=>{assert.deepEqual(searchDiscoveryOptions(options,".*"),[]);assert.deepEqual(searchDiscoveryOptions(options,"not present"),[]);});
test("same labels retain distinct source IDs and counts",()=>{const a=[{value:"a",label:"Model",series_count:2},{value:"b",label:"Model",series_count:3}];assert.deepEqual(searchDiscoveryOptions(a,"model"),a);assert.deepEqual(searchDiscoveryOptions(a,"b"),[a[1]]);});
test("controls escaped in display and searchable without changing raw data",()=>{const a=[{value:"source\u202eX",label:"label\tA",series_count:2}];assert.equal(displayIdentifier(a[0]!.value),"source\\u{202e}X");assert.equal(displayIdentifier(a[0]!.label),"label\\u{9}A");assert.deepEqual(searchDiscoveryOptions(a,"\\u{202e}"),a);assert.equal(a[0]!.value,"source\u202eX");});
test("empty result remains empty",()=>assert.deepEqual(searchDiscoveryOptions([],""),[]));
