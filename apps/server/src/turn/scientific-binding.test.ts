import {describe, expect, it, vi} from "vitest";
import {handleTurn} from "./turn.ts";
import type {Conversation,ResultRow} from "../shared/types.ts";
import type {Results} from "../tools/results.ts";
import {bindScientific,scientificRequest} from "./scientific-binding.ts";
const q="In workspace afolu, For model GCAM-PR 7.0, scenario Cons_All, variable 'Economy|A & B, region Africa_Eastern, in source unit EJ/y: What is the absolute change from 2005 to 2050?";
const request=scientificRequest(q)!;
const row:ResultRow={...request.scope,years:{"2005":0,"2050":-2}};
describe("exact scientific series binding",()=>{
  it("preserves source labels and zero/negative observations",()=>{
    expect(request.scope.variable).toBe("'Economy|A & B");
    expect(bindScientific(request,[row]).status).toBe("bound");
  });
  it("rejects every identity mismatch",()=>{
    for (const k of Object.keys(request.scope)) expect(bindScientific(request,[{...row,[k]:"other"}]).status).toBe("no_match");
  });
  it("rejects aliases and duplicates",()=>{
    expect(bindScientific(request,[{...row,unit:"EJ/yr"}]).status).toBe("no_match");
    expect(bindScientific(request,[row,row]).status).toBe("ambiguous");
  });
  it("rejects out-of-scope API rows, missing workspace and result cap",()=>{
    expect(bindScientific(request,[row,{...row,scenario:"other"}],true).status).toBe("source_scope_mismatch");
    expect(bindScientific(request,[{...row,workspace_code:undefined}],true).status).toBe("source_scope_mismatch");
    expect(bindScientific(request,Array(1000).fill(row),true).status).toBe("source_limit");
  });
  it("rejects absent and non-finite endpoints, reversed ranges",()=>{
    for (const v of [null,true,NaN,Infinity,"4"]) expect(bindScientific(request,[{...row,years:{"2005":v,"2050":2}}]).status).toBe("missing_year");
    expect(bindScientific(scientificRequest(q.replace("2005 to 2050","2050 to 2005"))!,[row]).status).toBe("invalid_range");
  });
  it("checks maximum within its inclusive window",()=>{
    const r=scientificRequest(q.replace("absolute change from 2005 to 2050","maximum reported value between 2005 and 2050, inclusive"))!;
    expect(bindScientific(r,[{...row,years:{"2020":-3}}]).status).toBe("bound");
    expect(bindScientific(r,[{...row,years:{"2100":3}}]).status).toBe("missing_year");
  });
  it("uses exactRows once; no classifier, canonical-unit adapter or state mutation",async()=>{
    const denied=vi.fn(async():Promise<never>=>{throw Error("unexpected");});
    const exactRows=vi.fn(async()=>[row,{...row,unit:"EJ/yr"}]);
    const api:Results={distinct:denied,rows:denied,models:denied,exactRows};
    const c:Conversation={id:"binding",title:"test",messages:[]};
    const before=structuredClone(c);
    const r=await handleTurn(c,{text:q},api,denied);
    expect(r.kind).toBe("answer");expect(r.text).toContain("Absolute change (end minus start), 2005–2050: -2 EJ/y.");
    expect(r.text).toContain("Source: IAMPARIS results service (returned rows)");expect(r.plan).toBeUndefined();
    expect(exactRows).toHaveBeenCalledTimes(1);expect(exactRows).toHaveBeenCalledWith({workspace_code:["afolu"],modelName:["GCAM-PR 7.0"],scenario:["Cons_All"],variable:["'Economy|A & B"],region:["Africa_Eastern"]});
    expect(denied).not.toHaveBeenCalled();expect(c).toEqual(before);
  });
  it("does not fall back on adapter failure",async()=>{
    const denied=vi.fn(async():Promise<never>=>{throw Error("unexpected");});
    const exactRows=vi.fn(async():Promise<ResultRow[]>=>{throw Error("source error");});
    const c:Conversation={id:"binding",title:"test",messages:[]};
    const r=await handleTurn(c,{text:q},{distinct:denied,rows:denied,exactRows},denied);
    expect(r.text).toContain("source_unavailable");expect(denied).not.toHaveBeenCalled();expect(exactRows).toHaveBeenCalledTimes(1);
  });
});

it("live adapter retains source units and requests bounded first page",async()=>{
  const {liveResults}=await import("../tools/results.ts");
  const fetchSpy=vi.spyOn(globalThis,"fetch").mockImplementation(async()=>new Response(JSON.stringify({data:[row]}),{status:200}));
  try {
    const filters={workspace_code:["afolu"],modelName:["GCAM-PR 7.0"]};
    const rows=await liveResults().exactRows!(filters);
    expect(rows[0].unit).toBe("EJ/y");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(JSON.parse(String(fetchSpy.mock.calls[0][1]?.body))).toEqual({...filters,limit:1000,offset:0});
  } finally { fetchSpy.mockRestore(); }
});
