import React from "react";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ReplyCard } from "./ReplyCard.tsx";
import { mapDiscoveryReply, mapDiscoveryFailure } from "../../../server/src/integrations/discovery-v1/mapper.ts";
import { DiscoveryClientError } from "../../../server/src/integrations/discovery-v1/client.ts";
import type { DiscoveryRequest } from "../../../server/src/integrations/discovery-v1/schema.ts";

const request: DiscoveryRequest={schema_version:"1.0",request_id:"00000000-0000-4000-8000-000000000001",target:"year",filters:{workspace_code:["world-headed"],variable:["Capacity|Electricity|Wind"],region:["EU"]},years:{mode:"all"}};
const provenance={snapshot_id:"00000000-0000-4000-8000-000000000002",cache_timestamp:null,source_digest:"a".repeat(64),matched_series_count:1};
const render=(reply: ReturnType<typeof mapDiscoveryReply>|ReturnType<typeof mapDiscoveryFailure>)=>renderToStaticMarkup(<ReplyCard reply={reply} active={true} send={()=>{throw Error("read-only reply must not send an action");}}/>);
const noControls=(html:string)=>{expect(html).not.toMatch(/<button\b|<table\b|<a\b|<input\b/);};
describe("Phase 4F frontend read-only compatibility",()=>{
  it("renders real mapped year availability as text, not a numeric result or choice",()=>{
    const html=render(mapDiscoveryReply(request,{...request,engine:"iam-data-chatbot",status:"ok",options:[{value:"2030",label:"2030",series_count:1}],provenance}));
    expect(html).toContain("Available years: 1");expect(html).toContain("availability counts");expect(html).toContain("2030");expect(html).toContain("Python Discovery API v1");noControls(html);
  });
  it("renders no_data as no availability, not a zero observation",()=>{
    const html=render(mapDiscoveryReply(request,{...request,engine:"iam-data-chatbot",status:"no_data",options:[],provenance:{...provenance,matched_series_count:0}}));
    expect(html).toContain("No matching years");expect(html).toContain("does not mean the requested data values are zero");noControls(html);
  });
  it("renders sanitized failure without a chart or selection",()=>{
    const html=render(mapDiscoveryFailure(new DiscoveryClientError("INVALID_RESPONSE")));expect(html).toContain("No availability result was returned");noControls(html);
  });
});

const variableRequest: DiscoveryRequest = { ...request, target:"variable", filters:{workspace_code:["afolu"],region:["Africa_Eastern"]} };
function largeReply(size: number) {
  const options=Array.from({length:size},(_,i)=>({value:`v${String(i).padStart(3,"0")}`,label:`Variable ${String(i).padStart(3,"0")}`,series_count:1}));
  return mapDiscoveryReply(variableRequest,{...variableRequest,engine:"iam-data-chatbot",status:"ok",options,provenance:{...provenance,matched_series_count:size}});
}
describe("Phase 4G.6e.5e.3 complete read-only discovery display",()=>{
  for(const size of [101,500]) it(`renders all ${size} availability options, including the last source ID`,()=>{
    const reply=largeReply(size);const html=render(reply);
    expect(html).toContain(`Browse all ${size} available options`);
    expect(html).toContain(`Variable ${String(size-1).padStart(3,"0")}`);
    expect(html).toContain(`Source ID: v${String(size-1).padStart(3,"0")}`);
    expect(html).toContain("Search labels or source IDs");
    expect(html.match(/<li\b/g)).toHaveLength(size);
    expect(html).not.toMatch(/<button\b|<table\b|<a\b/);
    expect(reply).not.toHaveProperty("options");expect(reply).not.toHaveProperty("token");
  });
  it("retains complete availability in historical replies",()=>{
    const html=renderToStaticMarkup(<ReplyCard reply={largeReply(101)} active={false} send={()=>{throw Error("read-only");}}/>);
    expect(html).toContain("Browse all 101 available options");expect(html).toContain("Variable 100");
    expect(html).not.toContain("Offered:");
  });
  it("shows snapshot, digest, timestamp and year overlap disclosure",()=>{
    const html=render(mapDiscoveryReply(request,{...request,engine:"iam-data-chatbot",status:"ok",options:[{value:"2030",label:"2030",series_count:1}],provenance}));
    expect(html).toContain("Discovery provenance");expect(html).toContain(provenance.snapshot_id);expect(html).toContain(provenance.source_digest);expect(html).toContain("unavailable");expect(html).toContain("Year counts may overlap");
  });
  it("retains provenance but no options browser for no_data",()=>{
    const html=render(mapDiscoveryReply(request,{...request,engine:"iam-data-chatbot",status:"no_data",options:[],provenance:{...provenance,matched_series_count:0}}));
    expect(html).toContain("Discovery provenance");expect(html).not.toContain("Browse all");expect(html).not.toContain("Search labels or source IDs");
  });
  it("does not render a discovery browser for a failure",()=>{
    const html=render(mapDiscoveryFailure(new DiscoveryClientError("INVALID_RESPONSE")));expect(html).not.toContain("Discovery provenance");expect(html).not.toContain("Browse all");
  });
  it("escapes HTML and bidi controls while preserving raw identity",()=>{
    const value="raw\u202eX";const reply=mapDiscoveryReply(variableRequest,{...variableRequest,engine:"iam-data-chatbot",status:"ok",options:[{value,label:"<script>alert(1)</script>",series_count:1}],provenance});
    const html=render(reply);expect(html).not.toContain("<script>");expect(html).not.toContain("\u202e");expect(html).toContain("&lt;script&gt;");expect(html).toContain("raw\\u{202e}X");expect(reply.discovery.options[0]?.value).toBe(value);
  });
  it("native reply has no discovery UI",()=>{
    const html=renderToStaticMarkup(<ReplyCard reply={{kind:"answer",text:"Native answer",trace:[]}} active={true} send={()=>{throw Error("unexpected");}}/>);
    expect(html).toContain("Native answer");expect(html).not.toContain("Discovery provenance");
  });
});
