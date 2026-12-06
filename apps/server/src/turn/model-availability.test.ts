import { afterEach, describe, expect, it, vi } from "vitest";
import { handleTurn } from "./turn.ts";
import type { Conversation, Filters, Reply, ResultRow } from "../shared/types.ts";
import type { Results } from "../tools/results.ts";
const fresh=():Conversation=>({id:"test",title:"test",messages:[]});
const q="In workspace decarb-potentials, Which variables are available across all source units for model ATOM?";
const follow="And which scenarios are available for the same model?";
const row:ResultRow={workspace_code:"decarb-potentials",modelName:"ATOM",scenario:"BAU",variable:"Housing Electricity Demand",region:"GREECE",unit:"ktoe",years:{"2018":0,"2030":-1,"2050":null}};
function history(c:Conversation,text:string,r:Reply){c.messages.push({id:"u",role:"user",text},{id:"a",role:"assistant",text:r.text,reply:r});return JSON.parse(JSON.stringify(c)) as Conversation;}
function flags(active:boolean){for(const k of ["IAM_HYBRID_DISCOVERY_ENABLED","IAM_DISCOVERY_ACTIVE_ENABLED","IAM_DISCOVERY_EXPLICIT_MODEL_SCENARIO_ENABLED","IAM_DISCOVERY_EXPLICIT_VARIABLE_REGION_ENABLED","IAM_DISCOVERY_EXPLICIT_YEAR_ENABLED","IAM_DISCOVERY_EXPLICIT_CONTEXT_ENABLED"])vi.stubEnv(k,active?"1":"0");vi.stubEnv("IAM_HYBRID_DISCOVERY_MODE",active?"active":"off");vi.stubEnv("IAM_DISCOVERY_SHADOW_ENABLED","0");}
function fixture(){const deny=vi.fn(async():Promise<never>=>{throw Error("unexpected call");});const exactRows=vi.fn(async(f:Filters)=>{expect(f).toEqual({workspace_code:["decarb-potentials"],modelName:["ATOM"]});return [row,{...row,scenario:"Cluster 1"},{...row,scenario:"null-only",years:{"2050":null}}];});const api:Results={distinct:deny,rows:deny,models:deny,exactRows};vi.stubGlobal("fetch",deny);return {deny,api,exactRows};}
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});
describe("Phase 4G.6f.2a exact model-scoped availability",()=>{
 for(const active of [false,true]){
  it(`first explicit request and persisted same-model follow-up, hybrid=${active}`,async()=>{flags(active);const f=fixture(),c=fresh(),r=await handleTurn(c,{text:q},f.api,f.deny);expect(r.kind).toBe("answer");expect(r.facts).toEqual(["Housing Electricity Demand"]);expect(r.trace.some(t=>t.subject==="native-model-availability")).toBe(true);expect(r.discovery).toBeUndefined();const h=history(c,q,r),before=structuredClone(h),s=await handleTurn(h,{text:follow},f.api,f.deny);expect(s.kind).toBe("answer");expect(s.filters).toEqual(r.filters);expect(s.facts).toEqual(["BAU","Cluster 1"]);expect(s.discovery).toBeUndefined();expect(h).toEqual(before);expect(f.exactRows).toHaveBeenCalledTimes(2);expect(f.deny).not.toHaveBeenCalled();});
  it(`missing previous context fails closed, hybrid=${active}`,async()=>{flags(active);const f=fixture(),r=await handleTurn(fresh(),{text:follow},f.api,f.deny);expect(r.kind).toBe("error");expect(f.exactRows).not.toHaveBeenCalled();expect(f.deny).not.toHaveBeenCalled();});
 }
 it("failed native source cannot become unfiltered or classifier route",async()=>{flags(true);const f=fixture();f.exactRows.mockRejectedValueOnce(Error("synthetic secret"));const c=fresh(),r=await handleTurn(c,{text:q},f.api,f.deny);expect(r.kind).toBe("error");expect(r.text).not.toContain("synthetic secret");expect(f.exactRows).toHaveBeenCalledTimes(1);expect(f.deny).not.toHaveBeenCalled();});
 it("page chart competing with a prior availability answer blocks the referential request",async()=>{flags(false);const f=fixture(),c=fresh(),r=await handleTurn(c,{text:q},f.api,f.deny);const h=history(c,q,r),s=await handleTurn(h,{text:follow,context:{path:"/graphs",chart:{workspace:"afolu",filters:{modelName:["Other"]}}}},f.api,f.deny);expect(s.kind).toBe("error");expect(f.exactRows).toHaveBeenCalledTimes(1);expect(f.deny).not.toHaveBeenCalled();});
});
