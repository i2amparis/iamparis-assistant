import { afterEach, describe, expect, it, vi } from "vitest";
import { handleTurn } from "./turn.ts";
import type { Conversation, Filters, ResultRow } from "../shared/types.ts";
import type { Results } from "../tools/results.ts";
const ws="decarb-potentials";
const v="Average Annual Investment|Energy Supply|Electricity|Battery|Rooftop";
const queries=[
 [`In workspace ${ws}, Which models are available across all source units for scenario BAU_CL1, restricted to model ATOM?`,"ATOM","scenario","BAU_CL1"],
 [`In workspace ${ws}, Which scenarios are available across all source units for model ATOM, restricted to scenario BAU_CL1?`,"ATOM","scenario","BAU_CL1"],
 [`In workspace ${ws}, Which variables are available across all source units for model ATOM, restricted to variable ${v}?`,"ATOM","variable",v],
 [`In workspace ${ws}, Which regions are available across all source units for model OSeMOSYS-GR, restricted to region THE_NETHERLANDS?`,"OSeMOSYS-GR","region","THE_NETHERLANDS"],
 [`In workspace ${ws}, Which years are available across all source units for model ATOM, restricted to year 2035?`,"ATOM","year","2035"],
] as const;
const rows:ResultRow[]=[
 {workspace_code:ws,modelName:"ATOM",scenario:"BAU",variable:"V",region:"THE_NETHERLANDS",unit:"u",years:{"2030":0,"2035":null}},
 {workspace_code:ws,modelName:"OSeMOSYS-GR",scenario:"BAU_CL1",variable:v,region:"GREECE",unit:"u",years:{"2035":0}},
];
function flags(active:boolean){for(const k of ["IAM_HYBRID_DISCOVERY_ENABLED","IAM_DISCOVERY_ACTIVE_ENABLED","IAM_DISCOVERY_EXPLICIT_MODEL_SCENARIO_ENABLED","IAM_DISCOVERY_EXPLICIT_VARIABLE_REGION_ENABLED","IAM_DISCOVERY_EXPLICIT_YEAR_ENABLED","IAM_DISCOVERY_EXPLICIT_CONTEXT_ENABLED"])vi.stubEnv(k,active?"1":"0");vi.stubEnv("IAM_HYBRID_DISCOVERY_MODE",active?"active":"off");vi.stubEnv("IAM_DISCOVERY_SHADOW_ENABLED","0");}
function fixture(){const deny=vi.fn(async():Promise<never>=>{throw Error("unexpected transport or classifier");});const exactAvailabilityRows=vi.fn(async(f:Filters)=>rows.filter(r=>r.workspace_code===f.workspace_code?.[0]&&r.modelName===f.modelName?.[0]));const api:Results={distinct:deny,rows:deny,models:deny,exactRows:deny,exactAvailabilityRows};vi.stubGlobal("fetch",deny);return {deny,api,exactAvailabilityRows};}
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});
describe("restricted availability via real handleTurn",()=>{
 for(const active of [false,true])for(const [i,[q,model,dimension,value]] of queries.entries())it(`no-data case ${i+1}, hybrid=${active}`,async()=>{
  flags(active);const f=fixture(),c:Conversation={id:"test",title:"test",messages:[]},before=structuredClone(c);
  const r=await handleTurn(c,{text:q},f.api,f.deny);expect(r.kind).toBe("answer");expect(r.facts).toEqual([]);expect(r.trace[0].outcome).toBe("none");expect(r.text).toContain(value);expect(r.text).toContain(model);
  const anchor={workspace_code:[ws],modelName:[model]};expect(f.exactAvailabilityRows).toHaveBeenCalledTimes(1);expect(f.exactAvailabilityRows).toHaveBeenCalledWith(anchor);
  expect(r.filters).toEqual(dimension==="year"?anchor:{...anchor,[dimension]:[value]});if(dimension==="year")expect(r.years).toEqual([value]);
  expect(f.deny).not.toHaveBeenCalled();expect(r.discovery).toBeUndefined();expect(c).toEqual(before);
 });
});
