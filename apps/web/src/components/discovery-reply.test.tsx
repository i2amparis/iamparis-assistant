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
