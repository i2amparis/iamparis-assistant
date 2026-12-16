import {test} from "node:test";
import assert from "node:assert/strict";
import { verifiedConversationScope, observeDiscoveryContext } from "../apps/server/src/integrations/discovery-v1/context.ts";
import { decideDiscovery } from "../apps/server/src/integrations/discovery-v1/policy.ts";
const input={text:"Which years have data for this?"};
const env={IAM_HYBRID_DISCOVERY_ENABLED:"1",IAM_HYBRID_DISCOVERY_MODE:"shadow"};
const requestId="00000000-0000-4000-8000-000000000001";
function fixture(years:string[]=[]) {
  const filters={workspace_code:["world-headed"],variable:["Capacity|Electricity|Wind"],region:["EU"],modelName:["gcam"],scenario:["PR_Baseline"]};
  const draft={filters:structuredClone(filters),years:[...years],goal:"Explicit scope",assumed:[] as string[]};
  const row={workspace_code:"world-headed",variable:"Capacity|Electricity|Wind",region:"EU",modelName:"gcam",scenario:"PR_Baseline",unit:"GW",years:{"2030":0,"2050":20} as Record<string,number|null>};
  const py=years.length?Object.keys(row.years).filter(y=>years.includes(y)):Object.keys(row.years);
  return {draft,pending:{kind:"review",token:"token"},messages:[{role:"assistant",reply:{kind:"result",token:"token",filters:structuredClone(filters),years:[...years],plan:{version:1,filters:structuredClone(filters),years:py,rows:[row]},state:{draft:structuredClone(draft),pending:{kind:"review"}}}}]};
}
const reply=(c:ReturnType<typeof fixture>)=>c.messages[0]!.reply;
const scope=(c:unknown,i:unknown=input)=>verifiedConversationScope(c,i);
const decision=(c:unknown,text=input.text)=>decideDiscovery({mode:"shadow",input:{text},scope:scope(c,{text}),pending:false,requestId});
test("verified scope copies exact raw filters and all years",()=>{const c=fixture(),s=scope(c)!;assert.deepEqual(s.filters,c.draft.filters);assert.deepEqual(s.years,{mode:"all"});assert.equal(s.snapshot_id,undefined);s.filters.region!.push("IND");assert.deepEqual(c.draft.filters.region,["EU"]);});
test("year projection eligible from matching result review",()=>assert.equal(decision(fixture()).route,"shadow"));
test("model remains constrained, no silent broadening",()=>assert.deepEqual(decision(fixture(),"Which models provide this?"),{route:"native",reason:"target-constrained"}));
test("discrete years retained and sorted",()=>assert.deepEqual(scope(fixture(["2050","2030"]))?.years,{mode:"discrete",values:[2030,2050]}));
test("year projection with time constraint stays native",()=>assert.equal(decision(fixture(["2030"])).reason,"time-constrained"));
test("long contiguous requested years equivalent range",()=>assert.deepEqual(scope(fixture(Array.from({length:21},(_,i)=>String(2030+i))))?.years,{mode:"range",start:2030,end:2050}));
test("long noncontiguous selection refused",()=>assert.equal(scope(fixture(Array.from({length:13},(_,i)=>String(2030+i*2)))),null));
test("zero is valid observation",()=>assert.ok(scope(fixture(["2030"]))));
test("no invented unit filter",()=>assert.equal(scope(fixture())?.filters.unit,undefined));
const failures:[string,(c:ReturnType<typeof fixture>)=>void][]=[
 ["no history",c=>{c.messages=[];}],
 ["latest message not assistant",c=>{c.messages[0]!.role="user";}],
 ["latest reply not result",c=>{reply(c).kind="answer";}],
 ["stale review token",c=>{c.pending.token="changed";}],
 ["pending clarification",c=>{c.pending.kind="dimension";}],
 ["missing pending proof",c=>{delete (reply(c).state as Partial<typeof c.messages[0]["reply"]["state"]>).pending;}],
 ["draft changed",c=>{c.draft.filters.region=["IND"];}],
 ["plan changed",c=>{reply(c).plan.filters.region=["IND"];}],
 ["reply scope changed",c=>{reply(c).filters.region=["IND"];}],
 ["state changed",c=>{reply(c).state.draft.goal="other";}],
 ["unconfirmed assumed model",c=>{c.draft.assumed=["modelName"];}],
 ["unconfirmed historical default",c=>{reply(c).state.draft.assumed=["region"];}],
 ["raw case mismatch",c=>{reply(c).plan.rows[0]!.modelName="GCAM";}],
 ["row from other workspace",c=>{reply(c).plan.rows[0]!.workspace_code="eu-headed";}],
 ["row identity incomplete",c=>{reply(c).plan.rows[0]!.unit="";}],
 ["no rows",c=>{reply(c).plan.rows=[];}],
 ["nonfinite observation",c=>{reply(c).plan.rows[0]!.years["2030"]=Infinity;}],
 ["no observation for year",c=>{reply(c).plan.rows[0]!.years["2030"]=null;}],
 ["missing year key",c=>{delete reply(c).plan.rows[0]!.years["2030"];}],
 ["duplicate plan year",c=>{reply(c).plan.years=["2030","2030"];}],
 ["changed requested years",c=>{c.draft.years=["2050"];}],
 ["unconfirmed raw unit",c=>{for(const f of [c.draft.filters,reply(c).filters,reply(c).plan.filters,reply(c).state.draft.filters])Object.assign(f,{unit:["GW"]});}],
 ["filter value without observation",c=>{for(const f of [c.draft.filters,reply(c).filters,reply(c).plan.filters,reply(c).state.draft.filters])f.modelName.push("tiam");}],
 ["unknown filter",c=>{for(const f of [c.draft.filters,reply(c).filters,reply(c).plan.filters,reply(c).state.draft.filters])Object.assign(f,{secret:["x"]});}],
 ["duplicate filter value",c=>{for(const f of [c.draft.filters,reply(c).filters,reply(c).plan.filters,reply(c).state.draft.filters])f.region.push("EU");}],
];
for(const [name,mutate] of failures)test(`refuse ${name}`,()=>{const c=fixture();mutate(c);assert.equal(scope(c),null);});
test("reject chart context",()=>assert.equal(scope(fixture(),{...input,context:{path:"/analysis",chart:{}}}),null));
test("reject browser token turn",()=>assert.equal(scope(fixture(),{token:"token",option:"x"}),null));
test("reject active study search",()=>assert.equal(scope({...fixture(),brief:{}}),null));
test("no fallback to earlier successful result",()=>{const c=fixture();c.messages.push({...c.messages[0]!,reply:{...reply(c),kind:"error"}});assert.equal(scope(c),null);});
test("disabled is no observation",()=>assert.equal(observeDiscoveryContext(fixture(),input,{}),undefined));
test("native non-discovery intent no observation",()=>assert.equal(observeDiscoveryContext(fixture(),{text:"Show numbers"},env),undefined));
test("shadow is trace only, no mutation",()=>{const c=fixture(),before=structuredClone(c);const o=observeDiscoveryContext(c,input,env)!;assert.equal(o.choice,"native");assert.match(o.reason,/shadow: shadow.*no Python request/);assert.deepEqual(c,before);});
test("active is still observation only",()=>assert.match(observeDiscoveryContext(fixture(),input,{...env,IAM_HYBRID_DISCOVERY_MODE:"active"})!.reason,/active: delegate.*native response retained/));
test("pending with unverified context stays native",()=>{const c=fixture();c.pending.kind="dimension";assert.match(observeDiscoveryContext(c,input,env)!.reason,/native \(pending\)/);});
