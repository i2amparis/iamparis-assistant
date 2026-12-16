/** Strict runtime validation of the shared Discovery v1 JSON contract.
 * No alias expansion, no Markdown parsing, no numeric rows.
 */
export const targets = ["workspace_code", "variable", "region", "modelName", "scenario", "year"] as const;
export const fields = ["workspace_code", "variable", "region", "modelName", "scenario", "unit"] as const;
export type Target = typeof targets[number];
export type Field = typeof fields[number];
export type Filters = Partial<Record<Field, string[]>>;
export type Years = { mode: "all" } | { mode: "discrete"; values: number[] } | { mode: "range"; start: number; end: number };
export type DiscoveryRequest = { schema_version: "1.0"; request_id: string; target: Target; filters: Filters; years: Years; snapshot_id?: string };
export type DiscoveryOption = { value: string; label: string; series_count: number };
export type Provenance = { snapshot_id: string; cache_timestamp: string | null; source_digest: string; matched_series_count: number };
export type DiscoveryResponse = Omit<DiscoveryRequest, "snapshot_id"> & { engine: "iam-data-chatbot"; status: "ok" | "no_data"; options: DiscoveryOption[]; provenance: Provenance };
export type Capabilities = { schema_version: "1.0"; engine: "iam-data-chatbot"; discovery: { targets: Target[]; max_options: 500; year_modes: ["all", "discrete", "range"]; stateful: false }; source_digest: string };
export const errorStatus = { INVALID_REQUEST: 400, UNAUTHENTICATED: 401, SNAPSHOT_CHANGED: 409, SCOPE_TOO_BROAD: 422, RATE_LIMITED: 429, INTERNAL_ERROR: 500, SOURCE_CONFLICT: 503, NOT_READY: 503, DEADLINE_EXCEEDED: 504 } as const;
export type ErrorCode = keyof typeof errorStatus;
export type ErrorEnvelope = { schema_version: "1.0"; request_id: string | null; code: ErrorCode; message: string; retryable: boolean };
export class ContractError extends Error { constructor() { super("Discovery contract validation failed."); this.name = "ContractError"; } }
type Obj = Record<string, unknown>;
const own = (o: object, key: string) => Object.prototype.hasOwnProperty.call(o, key);
function require_(ok: unknown): asserts ok { if (!ok) throw new ContractError(); }
function object(v: unknown, required: readonly string[], optional: readonly string[] = []): Obj {
  require_(typeof v === "object" && v !== null && !Array.isArray(v));
  require_(Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);
  const o = v as Obj;
  require_(required.every(k => own(o,k)) && Object.keys(o).every(k => required.includes(k) || optional.includes(k)));
  return o;
}
const uuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v) && v.length === 36;
const digest = (v: unknown) => typeof v === "string" && /^[0-9a-f]{64}$/.test(v) && v.length === 64;
const identifier = (v: unknown): v is string => typeof v === "string" && [...v].length <= 300 && /^\S(?:[^\r\n]*\S)?$/u.test(v) && !/\s$/u.test(v) && !/[\uD800-\uDFFF]/u.test(v);
const year = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 1900 && v <= 2999;
const count = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
function array<T>(v: unknown, check: (x: unknown) => x is T, min: number, max: number): T[] {
  require_(Array.isArray(v) && v.length >= min && v.length <= max);
  const a = Array.from(v); require_(a.every(check) && new Set(a).size === a.length); return a as T[];
}
const base = ["schema_version", "request_id", "target", "filters", "years"] as const;
function scope(o: Obj) {
  require_(o.schema_version === "1.0" && uuid(o.request_id) && targets.includes(o.target as Target));
  const f = object(o.filters, [], fields);
  for (const [k,v] of Object.entries(f)) array(v, identifier, 1, k === "workspace_code" ? 1 : 12);
  for (const k of ["workspace_code", "variable", "region"]) require_(k === o.target || own(f,k));
  require_(!own(f, o.target as string));
  const y = object(o.years, ["mode"], ["values", "start", "end"]);
  if (y.mode === "all") object(y,["mode"]);
  else if (y.mode === "discrete") {
    object(y,["mode","values"]); const a = array(y.values,year,1,12);
    require_(a.every((v,i)=>i===0 || a[i-1]! < v));
  } else if (y.mode === "range") {
    object(y,["mode","start","end"]); require_(year(y.start) && year(y.end) && y.start <= y.end);
  } else throw new ContractError();
  require_(o.target !== "year" || y.mode === "all");
}
export function parseRequest(v: unknown): DiscoveryRequest {
  const o = object(v,base,["snapshot_id"]); scope(o);
  require_(!own(o,"snapshot_id") || uuid(o.snapshot_id)); return o as unknown as DiscoveryRequest;
}
/** Structural equality, ignoring JSON object key order, preserving array order. */
function equal(a: unknown,b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v,i)=>equal(v,b[i]));
  if (a && b && typeof a === "object" && typeof b === "object" && !Array.isArray(a) && !Array.isArray(b)) {
    const x = a as Obj, y = b as Obj; return Object.keys(x).length === Object.keys(y).length && Object.keys(x).every(k=>own(y,k)&&equal(x[k],y[k]));
  }
  return false;
}
function timestamp(v: unknown): boolean {
  if (v === null) return true;
  if (typeof v !== "string") return false;
  const m = /^(\d{4})-(\d{2})-(\d{2})[Tt](\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(?:[Zz]|[+-](\d{2}):(\d{2}))$/.exec(v);
  if (!m || m[0] !== v) return false;
  const [y,mo,d,h,mi,s] = m.slice(1,7).map(Number);
  const leap = y%4===0 && (y%100!==0 || y%400===0);
  const days = [31,leap?29:28,31,30,31,30,31,31,30,31,30,31];
  return y>=1 && mo>=1 && mo<=12 && d>=1 && d<=days[mo-1]! && h<=23 && mi<=59 && s<=59 && (!m[7] || (Number(m[7])<=23 && Number(m[8])<=59)) && Number.isFinite(Date.parse(v));
}
export function parseResponse(v: unknown, request: DiscoveryRequest, expectedDigest?: string): DiscoveryResponse {
  parseRequest(request);
  const o = object(v,[...base,"engine","status","options","provenance"]); scope(o);
  require_(base.every(k=>equal(o[k],request[k])) && o.engine === "iam-data-chatbot" && (o.status === "ok" || o.status === "no_data"));
  const p = object(o.provenance,["snapshot_id","cache_timestamp","source_digest","matched_series_count"]);
  require_(uuid(p.snapshot_id) && timestamp(p.cache_timestamp) && digest(p.source_digest) && count(p.matched_series_count));
  require_(!request.snapshot_id || request.snapshot_id === p.snapshot_id);
  require_(!expectedDigest || expectedDigest === p.source_digest);
  require_(Array.isArray(o.options) && o.options.length<=500);
  let previous: string | undefined, sum = 0;
  for (const item of o.options) {
    const x = object(item,["value","label","series_count"]);
    require_(identifier(x.value) && identifier(x.label) && count(x.series_count) && x.series_count>0 && x.series_count<=p.matched_series_count);
    require_(previous === undefined || Buffer.compare(Buffer.from(previous),Buffer.from(x.value))<0);
    if (o.target === "year") require_(/^[0-9]{4}$/.test(x.value) && year(Number(x.value)));
    previous=x.value; sum+=x.series_count; require_(Number.isSafeInteger(sum));
  }
  if (o.status === "no_data") require_(o.options.length===0 && p.matched_series_count===0);
  else require_(o.options.length>0 && p.matched_series_count>0);
  require_(o.target === "year" ? sum>=p.matched_series_count : sum===p.matched_series_count);
  return o as unknown as DiscoveryResponse;
}
export function parseCapabilities(v: unknown): Capabilities {
  const o=object(v,["schema_version","engine","discovery","source_digest"]);
  const d=object(o.discovery,["targets","max_options","year_modes","stateful"]);
  require_(o.schema_version==="1.0"&&o.engine==="iam-data-chatbot"&&digest(o.source_digest)&&equal(d.targets,targets)&&d.max_options===500&&equal(d.year_modes,["all","discrete","range"])&&d.stateful===false);
  return o as unknown as Capabilities;
}
export function parseError(v: unknown, status: number, requestId: string | null): ErrorEnvelope {
  const o=object(v,["schema_version","request_id","code","message","retryable"]);
  require_(o.schema_version==="1.0"&&(o.request_id===null||(uuid(o.request_id)&&o.request_id===requestId))&&typeof o.code==="string"&&own(errorStatus,o.code));
  const code=o.code as ErrorCode;
  require_(errorStatus[code]===status && typeof o.message==="string" && [...o.message].length>=1 && [...o.message].length<=500 && typeof o.retryable==="boolean");
  require_(!o.retryable || ["RATE_LIMITED","NOT_READY","DEADLINE_EXCEEDED"].includes(code));
  return o as unknown as ErrorEnvelope;
}
