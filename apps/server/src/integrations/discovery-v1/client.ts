/** Server-only, opt-in adapter. Never import from the browser app. */
import { parseRequest, parseResponse, parseCapabilities, parseError, ContractError } from "./schema.ts";
import type { Capabilities, DiscoveryRequest, DiscoveryResponse, ErrorCode } from "./schema.ts";
export type ClientFailure = ErrorCode | "DISABLED" | "CONFIGURATION" | "TRANSPORT" | "TIMEOUT" | "INVALID_RESPONSE" | "RESPONSE_TOO_LARGE";
export class DiscoveryClientError extends Error {
  readonly code: ClientFailure;
  readonly retryable: boolean;
  constructor(code: ClientFailure, retryable = false) { super(`Discovery request failed (${code}).`); this.name="DiscoveryClientError"; this.code=code; this.retryable=retryable; }
}
export interface DiscoveryClient {
  capabilities(): Promise<Capabilities>;
  discover(request: DiscoveryRequest, expectedDigest?: string): Promise<DiscoveryResponse>;
}
export const maxResponseBytes=2_000_000;
type Env = Record<string,string|undefined>;
/** Off by default. Configuration is read only when this server-side factory is invoked. */
export function createDiscoveryClient(env: Env = process.env, transport: typeof fetch = fetch): DiscoveryClient | null {
  if (env.IAM_HYBRID_DISCOVERY_ENABLED !== "1") return null;
  const key=env.IAM_DISCOVERY_API_KEY;
  let url: URL;
  try { url=new URL(env.IAM_DISCOVERY_BASE_URL || ""); } catch { throw new DiscoveryClientError("CONFIGURATION"); }
  const loopback=["localhost","127.0.0.1","[::1]"].includes(url.hostname);
  const timeout=Number(env.IAM_DISCOVERY_TIMEOUT_MS ?? "35000");
  if (!key || key.trim()!==key || /[^\x21-\x7e]/.test(key) || url.username || url.password || url.search || url.hash || url.pathname!=="/" || !(url.protocol==="https:"||(url.protocol==="http:"&&loopback)) || !Number.isInteger(timeout) || timeout<100 || timeout>120000) throw new DiscoveryClientError("CONFIGURATION");
  const origin=url.origin;
  async function send(path: string, request?: DiscoveryRequest): Promise<unknown> {
    const signal=AbortSignal.timeout(timeout);
    try {
      const response=await transport(`${origin}${path}`,{method:request?"POST":"GET",headers:{"X-API-Key":key!,"Accept":"application/json",...(request?{"Content-Type":"application/json"}:{})},body:request?JSON.stringify(request):undefined,signal,redirect:"error",cache:"no-store"});
      if (!response.body || response.headers.get("content-type")?.split(";",1)[0]?.trim().toLowerCase()!=="application/json") { await response.body?.cancel(); throw new DiscoveryClientError("INVALID_RESPONSE"); }
      const reader=response.body.getReader(), chunks: Uint8Array[]=[];
      let size=0;
      try { for (;;) { const {done,value}=await reader.read(); if(done) break; size+=value.byteLength; if(size>maxResponseBytes){ void reader.cancel().catch(()=>{}); throw new DiscoveryClientError("RESPONSE_TOO_LARGE"); } chunks.push(value); } } finally { reader.releaseLock(); }
      let payload: unknown;
      try { payload=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Buffer.concat(chunks))); } catch { throw new DiscoveryClientError("INVALID_RESPONSE"); }
      if (!response.ok) { const e=parseError(payload,response.status,request?.request_id??null); throw new DiscoveryClientError(e.code,e.retryable); }
      if (response.status!==200) throw new DiscoveryClientError("INVALID_RESPONSE");
      return payload;
    } catch (e) {
      if (e instanceof DiscoveryClientError) throw e;
      if (e instanceof ContractError) throw new DiscoveryClientError("INVALID_RESPONSE");
      throw new DiscoveryClientError(signal.aborted?"TIMEOUT":"TRANSPORT");
    }
  }
  return {
    async capabilities(){ const body=await send("/api/v1/capabilities"); try{return parseCapabilities(body);}catch{throw new DiscoveryClientError("INVALID_RESPONSE");} },
    async discover(request,expectedDigest){
      // Clone before the first await: caller mutation cannot change the comparison scope.
      let input: DiscoveryRequest;
      try { parseRequest(request); input=parseRequest(structuredClone(request)); } catch { throw new DiscoveryClientError("INVALID_REQUEST"); }
      const body=await send("/api/v1/discovery",input);
      try {return parseResponse(body,input,expectedDigest);}catch{throw new DiscoveryClientError("INVALID_RESPONSE");}
    },
  };
}
