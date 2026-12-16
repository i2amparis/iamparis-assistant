import { afterEach, describe, expect, it, vi } from "vitest";
import { handleTurn } from "./turn.ts";
import type { Conversation, Filters, Reply, ResultRow } from "../shared/types.ts";
import { liveResults, type Results } from "../tools/results.ts";
import { MODEL_AVAILABILITY_ROW_LIMIT } from "../shared/model-availability-limits.ts";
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

describe("Phase 4G.6f.2c-R1 bounded availability retrieval",()=>{
  const filters={workspace_code:["afolu"],modelName:["GCAM-PR 7.0"]};
  const query="In workspace afolu, Which variables are available across all source units for model GCAM-PR 7.0?";
  const base:ResultRow={workspace_code:"afolu",modelName:"GCAM-PR 7.0",scenario:"Cons_All",region:"Africa_Eastern",variable:"Variable 00",unit:"EJ/y",years:{"2005":0,"2050":null}};
  const large=()=>Array.from({length:5514},(_,i)=>({...base,variable:`Variable ${String(Math.floor(i*28/5514)).padStart(2,"0")}`,unit:i%2?"EJ/y":"EJ/yr"}));
  function mockRows(rows:unknown){
    const fetch=vi.fn(async(..._args: Parameters<typeof globalThis.fetch>)=>new Response(JSON.stringify({data:rows}),{status:200}));
    vi.stubGlobal("fetch",fetch);
    return fetch;
  }
  for(const hybrid of [false,true]){
    it(`returns all 28 variables from 5514 rows without pagination, hybrid=${hybrid}`,async()=>{
      flags(hybrid);
      const fetch=mockRows(large()),api=liveResults(),c=fresh(),before=structuredClone(c);
      const deny=vi.fn(async():Promise<never>=>{throw Error("unexpected classifier");});
      const result=await handleTurn(c,{text:query},api,deny);
      expect(result.kind).toBe("answer");
      expect(result.facts).toEqual(Array.from({length:28},(_,i)=>`Variable ${String(i).padStart(2,"0")}`));
      expect(result.filters).toEqual(filters);
      expect(result.text).toContain("5514 series rows");
      expect(result.source).toBe("IAMPARIS results API (native exact rows)");
      expect(result.discovery).toBeUndefined();
      expect(c).toEqual(before);
      expect(deny).not.toHaveBeenCalled();
      expect(fetch).toHaveBeenCalledTimes(1);
      expect(JSON.parse(String(fetch.mock.calls[0]![1]?.body))).toEqual({...filters,limit:MODEL_AVAILABILITY_ROW_LIMIT,offset:0});
    });
  }
  it("preserves source units and the separate scientific request bound",async()=>{
    const fetch=mockRows([base,{...base,unit:"EJ/yr"}]),api=liveResults();
    expect((await api.exactAvailabilityRows!(filters)).map(r=>r.unit)).toEqual(["EJ/y","EJ/yr"]);
    expect((await api.exactRows!(filters)).map(r=>r.unit)).toEqual(["EJ/y","EJ/yr"]);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(JSON.parse(String(fetch.mock.calls[1]![1]?.body))).toEqual({...filters,limit:1000,offset:0});
    mockRows(large());
    await expect(api.exactRows!(filters)).rejects.toThrow();
  });
  it("rejects saturation, overflow, malformed rows and late out-of-scope rows",async()=>{
    flags(true);
    const cases:[unknown,string][]=[
      [Array(MODEL_AVAILABILITY_ROW_LIMIT).fill(base),"source_limit"],
      [Array(MODEL_AVAILABILITY_ROW_LIMIT+1).fill(base),"source_unavailable"],
      [[...large(),{...base,years:{"2005":"invalid"}}],"source_unavailable"],
      [[...large(),{...base,modelName:"Other"}],"source_scope_mismatch"],
    ];
    for(const [rows,reason] of cases){
      const fetch=mockRows(rows),c=fresh(),before=structuredClone(c);
      const deny=vi.fn(async():Promise<never>=>{throw Error("unexpected classifier");});
      const reply=await handleTurn(c,{text:query},liveResults(),deny);
      expect(reply.kind).toBe("error");expect(reply.text).toContain(reason);
      expect(reply.facts).toBeUndefined();expect(reply.discovery).toBeUndefined();
      expect(c).toEqual(before);expect(deny).not.toHaveBeenCalled();expect(fetch).toHaveBeenCalledTimes(1);
    }
  });
  it("does not fall back to the old adapter on a new retrieval failure",async()=>{
    flags(true);
    const f=fixture();
    const exactAvailabilityRows=vi.fn(async():Promise<ResultRow[]>=>{throw Error("synthetic private error");});
    const reply=await handleTurn(fresh(),{text:q},{...f.api,exactAvailabilityRows},f.deny);
    expect(reply.kind).toBe("error");expect(reply.text).toContain("source_unavailable");
    expect(reply.text).not.toContain("synthetic private error");
    expect(exactAvailabilityRows).toHaveBeenCalledTimes(1);
    expect(f.exactRows).not.toHaveBeenCalled();expect(f.deny).not.toHaveBeenCalled();
  });
  it("keeps the original cap for older injected adapters",async()=>{
    flags(false);
    const f=fixture();f.exactRows.mockResolvedValueOnce(Array(1000).fill(row));
    const reply=await handleTurn(fresh(),{text:q},f.api,f.deny);
    expect(reply.kind).toBe("error");expect(reply.text).toContain("source_limit");
  });
});
