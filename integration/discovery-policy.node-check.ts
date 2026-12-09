import { test } from "node:test";
import assert from "node:assert/strict";
import { decideDiscovery, routingMode } from "../apps/server/src/integrations/discovery-v1/policy.ts";
import type { PolicyInput, ScopeEvidence } from "../apps/server/src/integrations/discovery-v1/policy.ts";
import type { Filters, Target } from "../apps/server/src/integrations/discovery-v1/schema.ts";
const id = "00000000-0000-4000-8000-000000000001";
const snap = "00000000-0000-4000-8000-000000000002";
function base(): PolicyInput {
  return { mode:"active", pending:false, input:{text:"Which models provide this?"}, requestId:id,
    scope:{origin:"verified-raw-scope", filters:{workspace_code:["world-headed"], variable:["Capacity|Electricity|Wind"], region:["EU"], scenario:["PR_Baseline"], unit:["GW"]}, years:{mode:"discrete", values:[2030,2050]}, snapshot_id:snap} };
}
const scope = (p:PolicyInput) => p.scope!;
function native(p:PolicyInput, reason:string) { assert.deepEqual(decideDiscovery(p),{route:"native",reason}); }
test("off default",()=>assert.equal(routingMode({}),"off"));
test("mode alone cannot enable",()=>assert.equal(routingMode({IAM_HYBRID_DISCOVERY_MODE:"active"}),"off"));
test("sdk flag alone cannot route",()=>assert.equal(routingMode({IAM_HYBRID_DISCOVERY_ENABLED:"1"}),"off"));
test("invalid mode fails closed",()=>assert.equal(routingMode({IAM_HYBRID_DISCOVERY_ENABLED:"1",IAM_HYBRID_DISCOVERY_MODE:"ACTIVE"}),"off"));
test("shadow enabled",()=>assert.equal(routingMode({IAM_HYBRID_DISCOVERY_ENABLED:"1",IAM_HYBRID_DISCOVERY_MODE:"shadow"}),"shadow"));
test("active enabled",()=>assert.equal(routingMode({IAM_HYBRID_DISCOVERY_ENABLED:"1",IAM_HYBRID_DISCOVERY_MODE:"active"}),"active"));
test("off overrides eligibility",()=>native({...base(),mode:"off"},"disabled"));
test("pending overrides eligibility",()=>native({...base(),pending:true},"pending"));
test("option selection stays native",()=>native({...base(),input:{token:id,option:"gcam"}},"selection"));
test("no verified scope",()=>native({...base(),scope:null},"unverified-scope"));
test("ordinary draft is not evidence",()=>native({...base(),scope:{...scope(base()),origin:"draft"} as unknown as ScopeEvidence},"unverified-scope"));
test("shadow retains request but is not delegate",()=>assert.equal(decideDiscovery({...base(),mode:"shadow"}).route,"shadow"));
test("exact scope and pinned snapshot",()=>{const p=base();const r=decideDiscovery(p);assert.equal(r.route,"delegate");assert.deepEqual(r.request,{schema_version:"1.0",request_id:id,target:"modelName",filters:scope(p).filters,years:scope(p).years,snapshot_id:snap});});
test("no mutation and no shared arrays",()=>{const p=base();const before=structuredClone(p);const r=decideDiscovery(p);assert.deepEqual(p,before);if(r.route!=="native"){r.request.filters.region!.push("IND");assert.deepEqual(p,before);}});
test("case and ordinary spacing",()=>assert.equal(decideDiscovery({...base(),input:{text:"  WHICH  Models report this?  "}}).route,"delegate"));
test("target already constrained is not silently removed",()=>{const p=base();scope(p).filters.modelName=["gcam"];native(p,"target-constrained");});
test("time already constrained is not silently removed",()=>native({...base(),input:{text:"Which years have data for this?"}},"time-constrained"));
test("range preserved",()=>{const p=base();scope(p).years={mode:"range",start:2030,end:2050};const r=decideDiscovery(p);assert.notEqual(r.route,"native");if(r.route!=="native")assert.deepEqual(r.request.years,scope(p).years);});
test("all years explicit",()=>{const p=base();scope(p).years={mode:"all"};p.input={text:"Which years are available for this?"};const r=decideDiscovery(p);assert.notEqual(r.route,"native");if(r.route!=="native")assert.equal(r.request.target,"year");});
for(const [target,text] of [["scenario","Which scenarios report this?"],["region","Which regions provide this?"],["region","Which countries report this?"],["variable","Which variables are available for this scope?"],["workspace_code","Which studies report this?"],["workspace_code","Which workspaces provide this?"]] as [Target,string][]){test("projection: "+text,()=>{const p=base();delete scope(p).filters[target as keyof Filters];p.input={text};const r=decideDiscovery(p);assert.equal(r.route,"delegate");assert.equal(r.request.target,target);});}
for(const text of ["Which model did you use?","Compare GCAM and TIAM","Show wind capacity in EU in 2050","What does PPP mean?","Open the results page","Which models provide this and plot it?","Which models do not provide this?","Which models provide this in India?","Which models provide this?; use 2050","Which models provide this?\nShow data","Which models provide this??","Which models provide that?","Don't tell me which models provide this","Which models provide this instead?"]){test("native: "+text,()=>native({...base(),input:{text}},"unsupported-intent"));}
for(const [label,edit] of [["missing study",(p:PolicyInput)=>{delete scope(p).filters.workspace_code;}],["multiple studies",(p:PolicyInput)=>{scope(p).filters.workspace_code=["world-headed","eu-headed"];}],["missing region",(p:PolicyInput)=>{delete scope(p).filters.region;}],["unsorted years",(p:PolicyInput)=>{scope(p).years={mode:"discrete",values:[2050,2030]};}],["inverted range",(p:PolicyInput)=>{scope(p).years={mode:"range",start:2050,end:2030};}],["empty unit",(p:PolicyInput)=>{scope(p).filters.unit=[];}],["bad UUID",(p:PolicyInput)=>{p.requestId="bad";}],["bad snapshot",(p:PolicyInput)=>{scope(p).snapshot_id="bad";}]] as [string,(p:PolicyInput)=>void][]){test("invalid: "+label,()=>{const p=base();edit(p);native(p,"invalid-scope");});}
