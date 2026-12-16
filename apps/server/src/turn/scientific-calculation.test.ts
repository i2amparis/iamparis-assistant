import {describe, it, expect, vi} from "vitest";
import {calculateScientific, calculationMessage} from "./scientific-calculation.ts";
import {scientificRequest, bindScientific} from "./scientific-binding.ts";
import {handleTurn} from "./turn.ts";
import type {Conversation, ResultRow} from "../shared/types.ts";
const prefix="In workspace afolu, For model GCAM-PR 7.0, scenario Cons_All, variable 'Economy|A & B, region Africa_Eastern, in source unit EJ/y: ";
const questions={value:"What is the value in 2005?",absolute_change:"What is the absolute change from 2005 to 2050?",percentage_change:"What is the percentage change from 2005 to 2050?",direction:"Does the value increase, decrease or stay unchanged between 2005 and 2050?",maximum:"What is the maximum reported value between 2005 and 2050, inclusive?"};
function run(op:keyof typeof questions, years:Record<string,unknown>) {
  const request=scientificRequest(prefix+questions[op])!;
  const binding=bindScientific(request,[{...request.scope,years}],true);
  return {request,binding,result:calculateScientific(request,binding)};
}
describe("deterministic scientific calculations",()=>{
  it("preserves zero and negative points",()=>{
    expect(run("value",{"2005":0}).result.value).toBe(0);
    expect(run("value",{"2005":-3.2}).result.value).toBe(-3.2);
  });
  it("uses signed end minus start",()=>expect(run("absolute_change",{"2005":10,"2050":6}).result.value).toBe(-4));
  it("computes percentage with explicit negative-baseline caveat",()=>{
    expect(run("percentage_change",{"2005":10,"2050":15}).result.value).toBe(50);
    const {request,binding,result}=run("percentage_change",{"2005":-10,"2050":-5});
    expect(result.value).toBe(-50);expect(calculationMessage(request,binding,result)).toContain("baseline is negative");
  });
  it("rejects zero baselines",()=>{
    for (const x of [0,-0]) expect(run("percentage_change",{"2005":x,"2050":1}).result.status).toBe("zero_baseline");
  });
  it("compares endpoints for direction, without subtraction overflow",()=>{
    for(const [x,y,label] of [[0,1,"increase"],[0,-1,"decrease"],[0,0,"unchanged"],[-1e308,1e308,"increase"]] as const) expect(run("direction",{"2005":x,"2050":y}).result.value).toBe(label);
  });
  it("retains all tied maximum years, excludes nonfinite and out-of-window values",()=>{
    const {request,binding,result}=run("maximum",{"2000":100,"2050":-2,"2020":-2,"2005":-3,"2010":null,"2015":NaN,"2025":true,"2030":"5","2100":100});
    expect(result.value).toBe(-2);expect(result.years).toEqual([2020,2050]);expect(result.observations).toHaveLength(3);
    expect(calculationMessage(request,binding,result)).toContain("year(s): 2020, 2050");
  });
  it("rejects missing data",()=>{
    expect(run("maximum",{"2000":1,"2020":null}).result.status).toBe("missing_year");
    expect(run("absolute_change",{"2005":1,"2050":null}).result.status).toBe("missing_year");
  });
  it("fails closed on arithmetic overflow",()=>{
    expect(run("absolute_change",{"2005":-1e308,"2050":1e308}).result.status).toBe("numeric_overflow");
    expect(run("percentage_change",{"2005":1e-300,"2050":1e300}).result.status).toBe("numeric_overflow");
  });
  it("defensively validates bound rows",()=>{
    const {request,binding}=run("value",{"2005":2});
    expect(calculateScientific(request,{status:"bound"}).status).toBe("invalid_binding");
    expect(calculateScientific(request,{status:"bound",row:{...binding.row,region:"other"}}).status).toBe("source_scope_mismatch");
    expect(calculateScientific(request,{status:"ambiguous"}).status).toBe("ambiguous");
  });
  it("renders largest finite number, scope and caveat",()=>{
    const {request,binding,result}=run("value",{"2005":Number.MAX_VALUE});
    const text=calculationMessage(request,binding,result);
    expect(text).toContain(String(Number.MAX_VALUE));expect(text).not.toContain("Infinity");
    for(const [key,v] of Object.entries(request.scope)) expect(text).toContain(`${key}=${v}`);
    expect(text).toContain("not independently verified");
  });
  it("keeps same-year difference zero",()=>{
    const request=scientificRequest(prefix+questions.absolute_change.replace("2050","2005"))!;
    const b=bindScientific(request,[{...request.scope,years:{"2005":7}}]);
    expect(calculateScientific(request,b)).toEqual({status:"ok",value:0,years:[2005,2005],observations:[[2005,7]]});
  });
  it("computes full turn even with active flags, without classifier or hybrid fetch",async()=>{
    vi.stubEnv("IAM_HYBRID_DISCOVERY_ENABLED","1");vi.stubEnv("IAM_HYBRID_DISCOVERY_MODE","active");vi.stubEnv("IAM_DISCOVERY_ACTIVE_ENABLED","1");
    const denied=vi.fn(async():Promise<never>=>{throw Error("unexpected");});
    const request=scientificRequest(prefix+questions.maximum)!;
    const row:ResultRow={...request.scope,years:{"2005":2,"2020":9,"2050":3}};
    const exactRows=vi.fn(async()=>[row]);
    const fetchSpy=vi.spyOn(globalThis,"fetch").mockImplementation(async()=>{throw Error("unexpected fetch")});
    const c:Conversation={id:"calc",title:"test",messages:[],draft:{filters:{workspace_code:["afolu"]},years:[],goal:"prior",lockedWorkspace:"afolu"},pending:{kind:"review",token:"prior",options:[]}};
    const before=structuredClone(c);
    try {
      const r=await handleTurn(c,{text:prefix+questions.maximum},{distinct:denied,rows:denied,models:denied,exactRows},denied);
      expect(r.kind).toBe("answer");expect(r.text).toContain("9 EJ/y; year(s): 2020");expect(r.plan).toBeUndefined();
      expect(exactRows).toHaveBeenCalledTimes(1);expect(denied).not.toHaveBeenCalled();expect(fetchSpy).not.toHaveBeenCalled();expect(c).toEqual(before);
    } finally { fetchSpy.mockRestore();vi.unstubAllEnvs(); }
  });
  it("fails closed at full turn on zero baseline",async()=>{
    const denied=vi.fn(async():Promise<never>=>{throw Error("unexpected");});
    const request=scientificRequest(prefix+questions.percentage_change)!;
    const row:ResultRow={...request.scope,years:{"2005":0,"2050":4}};
    const c:Conversation={id:"zero",title:"test",messages:[]};
    const r=await handleTurn(c,{text:prefix+questions.percentage_change},{distinct:denied,rows:denied,exactRows:async()=>[row]},denied);
    expect(r.kind).toBe("error");expect(r.text).toContain("zero_baseline");expect(r.text).toContain("No calculation was performed");expect(denied).not.toHaveBeenCalled();
  });
});
