import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { explicitRestrictedAvailability, explicitModelAvailability, modelAvailabilityTurn, projectModelAvailability } from "../apps/server/src/turn/model-availability.ts";
import type { Conversation, Filters, ResultRow } from "../apps/server/src/shared/types.ts";
import type { Results } from "../apps/server/src/tools/results.ts";
import { MODEL_AVAILABILITY_ROW_LIMIT } from "../apps/server/src/shared/model-availability-limits.ts";

// Synthetic observations; the numbers below are not IAMPARIS measurements.
const ws="decarb-potentials";
const rooftop="Average Annual Investment|Energy Supply|Electricity|Battery|Rooftop";
const rows:ResultRow[]=[
 {workspace_code:ws,modelName:"ATOM",scenario:"BAU",variable:"V",region:"THE_NETHERLANDS",unit:"u1",years:{"2030":0,"2035":null}},
 {workspace_code:ws,modelName:"ATOM",scenario:"BAU",variable:"V",region:"THE_NETHERLANDS",unit:"u2",years:{"2030":-2,"2035":null}},
 {workspace_code:ws,modelName:"OSeMOSYS-GR",scenario:"BAU_CL1",variable:rooftop,region:"GREECE",unit:"u3",years:{"2035":0}},
 {workspace_code:ws,modelName:"OSeMOSYS-GR",scenario:"Null-only",variable:"no observations",region:"THE_NETHERLANDS",unit:"u4",years:{"2035":null}},
];
const bytes=readFileSync(new URL("./benchmark/freeze-v2/candidates-v2.json",import.meta.url));
assert.equal(createHash("sha256").update(bytes).digest("hex"),"7b372e81eeddc79a9c8f879c4e919bdab1812600824eb21a0beb50f4d56217e1");
const cases: {id:string;turns:string[]}[]=JSON.parse(bytes.toString()).scenarios;
const ids=["NOD-02","NOD-04","NOD-06","NOD-08","NOD-10"];
const qs=Object.fromEntries(ids.map(id=>[id,cases.find(c=>c.id===id)!.turns[0]!]));
const workspaces=[{id:ws,label:ws}];
const fresh=():Conversation=>({id:"test",title:"test",messages:[],draft:{goal:"Existing selection",filters:{workspace_code:["old"],modelName:["old"]},years:["2020"]}});
function fixture(override?:unknown){
 const calls:Filters[]=[];let denied=0;
 const deny=async():Promise<never>=>{denied++;throw Error("unexpected call");};
 const api:Results={distinct:deny,rows:deny,models:deny,exactRows:deny,exactAvailabilityRows:async f=>{calls.push(structuredClone(f));return (override===undefined?rows.filter(r=>r.workspace_code===f.workspace_code?.[0]&&r.modelName===f.modelName?.[0]):override) as ResultRow[];}};
 return {calls,api,denied:()=>denied};
}
const call=(q:string,f=fixture(),c=fresh())=>modelAvailabilityTurn(c,{text:q},f.api,workspaces);
for(const id of ids) test(`${id} exact restricted no-data without context mutation`,async()=>{
 const q=qs[id]!, f=fixture(),c=fresh(),before=structuredClone(c),scope=explicitRestrictedAvailability(q)!;
 assert.ok(scope); assert.equal(explicitModelAvailability(q),undefined);
 const r=await call(q,f,c);
 assert.equal(r?.kind,"answer");assert.deepEqual(r?.facts,[]);assert.equal(r?.trace[0].outcome,"none");
 assert.ok(r?.text.includes(scope.model)&&r?.text.includes(scope.restriction.value));
 const filters:Filters={workspace_code:[ws],modelName:[scope.model]};
 assert.deepEqual(f.calls,[filters]);
 if(scope.restriction.dimension==="year") assert.deepEqual(r?.years,[scope.restriction.value]);
 else filters[scope.restriction.dimension]=[scope.restriction.value];
 assert.deepEqual(r?.filters,filters);assert.deepEqual(c,before);assert.equal(f.denied(),0);
 assert.ok(!r?.options&&!r?.plan&&!r?.token&&!r?.discovery);
});
test("other frozen prompts retain existing route coverage",()=>{
 const got=cases.flatMap(c=>c.turns.flatMap((q,i)=>explicitRestrictedAvailability(q)?[`${c.id}:${i+1}`]:[]));
 assert.deepEqual(got,ids.map(id=>`${id}:1`));
});
function query(target:string,model:string,dim:string,value:string){return `In workspace ${ws}, Which ${target} are available across all source units for model ${model}, restricted to ${dim} ${value}?`;}
for(const [target,model,dim,value,expected] of [
 ["years","ATOM","year","2030",["2030"]],
 ["years","ATOM","year","2035",[]],
 ["variables","ATOM","year","2030",["V"]],
 ["regions","ATOM","scenario","BAU",["THE_NETHERLANDS"]],
 ["models","OSeMOSYS-GR","scenario","BAU_CL1",["OSeMOSYS-GR"]],
 ["scenarios","ATOM","region","THE_NETHERLANDS",["BAU"]],
 ["regions","ATOM","scenario","bau",[]],
 ["years","ATOM","year","9999",[]],
 ["variables","OSeMOSYS-GR","region","THE_NETHERLANDS",[]],
] as const) test(`positive/negative literal scope ${target}/${model}/${dim}/${value}`,async()=>{
 const r=await call(query(target,model,dim,value));assert.equal(r?.kind,"answer");assert.deepEqual(r?.facts,expected);
});
test("reverse order and arbitrary labels, not benchmark-specific",async()=>{
 const q="In workspace decarb-potentials, Which models are available across all source units for scenario Synthetic X, restricted to model New-Model 9?";
 const row={...rows[0]!,modelName:"New-Model 9",scenario:"Synthetic X"};
 const r=await call(q,fixture([row]));assert.deepEqual(r?.facts,["New-Model 9"]);assert.deepEqual(r?.filters,{workspace_code:[ws],modelName:["New-Model 9"],scenario:["Synthetic X"]});
});
for(const [name,raw,reason] of [
 ["not rows",{},"source_unavailable"],
 ["out of anchor",[rows[0],rows[2]],"source_scope_mismatch"],
 ["late invalid row",[rows[0],{...rows[1],scenario:"wrong",years:{"2035":"bad"}}],"invalid_row"],
 ["saturated",Array(MODEL_AVAILABILITY_ROW_LIMIT).fill(rows[0]),"source_limit"],
] as const) test(`fail closed: ${name}`,async()=>{
 const f=fixture(raw);const r=await call(qs["NOD-10"]!,f);assert.equal(r?.kind,"error");assert.ok(r?.text.includes(reason));assert.deepEqual(r?.years,["2035"]);assert.equal(r?.facts,undefined);assert.equal(f.calls.length,1);assert.equal(f.denied(),0);
});
test("no widening or old-adapter retry after source exception",async()=>{
 const f=fixture();f.api.exactAvailabilityRows=async()=>{throw Error("PRIVATE");};
 const r=await call(qs["NOD-06"]!,f);assert.equal(r?.kind,"error");assert.ok(!r?.text.includes("PRIVATE"));assert.equal(f.denied(),0);
});
test("restricted prior answer never authorizes unrestricted same-model follow-up",async()=>{
 const f=fixture(),c=fresh(),q=query("years","ATOM","year","2030");const r=(await call(q,f,c))!;
 c.messages.push({id:"u",role:"user",text:q},{id:"a",role:"assistant",text:r.text,reply:r});
 const next=await call("And which scenarios are available for the same model?",f,c);assert.equal(next?.kind,"error");assert.equal(f.calls.length,1);
});
test("other grammar and ambiguous constraints are not newly claimed",()=>{
 for(const q of [query("years","ATOM","year","2030 and 2035"),query("years","ATOM","model","B"),query("years","ATOM","year","2030").replace("?","? and plot"),query("years","ATOM","scenario","S and model B")])assert.equal(explicitRestrictedAvailability(q),undefined);
});
test("projected year stays finite even with null-only matched row",()=>{
 const scope=explicitRestrictedAvailability(qs["NOD-10"]!)!;assert.deepEqual(projectModelAvailability(scope,rows.slice(0,2)),{status:"no_data",values:[],rows:2,finiteRows:0});
});
