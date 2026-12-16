import { z } from "zod";
import { config } from "../config.ts";
import type { Dimension, Filters, ModelProfile, ResultRow } from "../shared/types.ts";
import { canonicalUnit } from "./curation.ts";
import { MODEL_AVAILABILITY_ROW_LIMIT } from "../shared/model-availability-limits.ts";

export interface Results {
  distinct(dimension: Dimension, filters: Filters): Promise<string[]>;
  rows(filters: Filters): Promise<ResultRow[]>;
  /** Scientific requests need source labels, not canonical display units. */
  exactRows?(filters: Filters): Promise<ResultRow[]>;
  /** Separate bounded retrieval for model availability; no pagination assumption. */
  exactAvailabilityRows?(filters: Filters): Promise<ResultRow[]>;
  /** The IAMPARIS model registry; optional so data-only adapters and tests can omit it. */
  models?(): Promise<ModelProfile[]>;
}
const modelSchema = z.object({
  id: z.union([z.number(), z.string()]),
  modelName: z.string(),
  long_name: z.string().nullish(),
  institute: z.string().nullish(),
  model_type: z.string().nullish(),
  description: z.string().nullish(),
});
const rowSchema = z.object({
  modelName: z.string(),
  scenario: z.string(),
  region: z.string(),
  variable: z.string(),
  unit: z.string(),
  workspace_code: z.string().nullable().optional(),
  years: z.record(z.string(), z.number().finite().nullable()),
});

/** The service could not be reached; nothing is known about the data that was asked for. */
export class ServiceUnavailable extends Error {}
/** For lookups where one study's failure may be skipped: an outage must not read as "no data". */
export const noneUnlessDown = (error: unknown): string[] => {
  if (error instanceof ServiceUnavailable) throw error;
  return [];
};
const passing = new Set([429, 502, 503, 504]);
const retryDelays = [300, 1000];

/**
 * Fetch and read a response, trying again after a dropped connection or a passing server error.
 * A timeout is not repeated: the user has already waited. `read` consumes the body.
 */
async function request<T>(service: string, url: string, init: RequestInit, read: (response: Response) => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    let timedOut = false;
    try {
      const response = await fetch(url, { ...init, signal: AbortSignal.timeout(config.apiTimeout), redirect: "error" });
      if (!passing.has(response.status)) return await read(response);
      await response.body?.cancel();
    } catch (error) {
      timedOut = (error as Error).name === "TimeoutError";
      // fetch reports a lost connection as TypeError, also while the body is read.
      if (!timedOut && !(error instanceof TypeError)) throw error;
    }
    if (timedOut || attempt >= retryDelays.length)
      throw new ServiceUnavailable(`${service} ${timedOut ? "is not responding" : "cannot be reached"} right now, so I could not check the data. Please send your question again in a minute.`);
    await new Promise((done) => setTimeout(done, retryDelays[attempt]));
  }
}

/** Read bounded JSON from the configured results service; redirects are refused. */
async function post(path: string, body: unknown): Promise<unknown> {
  const text = await request(
    "The IAMPARIS results service",
    `${config.resultsUrl.replace(/\/$/, "")}${path}`,
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) },
    async (response) => {
      if (!response.ok || !response.body)
        throw new Error("The IAMPARIS results service is unavailable. Your selections have been kept; try again.");
      const reader = response.body.getReader();
      const chunks: Uint8Array[] = [];
      let size = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > config.maxResponseBytes) {
          await reader.cancel();
          throw new Error("This query is too large. Choose a narrower study or variable.");
        }
        chunks.push(value);
      }
      return Buffer.concat(chunks).toString("utf8");
    },
  );
  return JSON.parse(text);
}

/** Build a live API adapter; distinct values are cached for five minutes per filter combination. */
export function liveResults(): Results {
  const cache = new Map<string, { expires: number; values: string[] }>();
  let registry: { expires: number; models: ModelProfile[] } | undefined;
  return {
    /** Model profiles from the CMS, cached for an hour; the URL is fixed configuration. */
    async models() {
      if (registry && registry.expires > Date.now()) return registry.models;
      const url = `${config.modelsUrl}?limit=-1&filter[status][_eq]=active&fields=id,modelName,long_name,institute,model_type,description`;
      let payload: unknown;
      try {
        payload = await request("The IAMPARIS model registry", url, {}, async (response) => {
          if (!response.ok) throw new Error("The model registry is unavailable. Try again shortly.");
          return response.json();
        });
      } catch (error) {
        // Descriptions change rarely: an older copy is better than none.
        if (registry) return registry.models;
        throw error;
      }
      const data = z.object({ data: z.array(modelSchema).max(2000) }).parse(payload).data;
      const models = data.map((m) => ({
        id: String(m.id),
        name: m.modelName,
        longName: m.long_name || undefined,
        institute: m.institute || undefined,
        type: m.model_type || undefined,
        description: m.description?.slice(0, 3000) || undefined,
      }));
      registry = { expires: Date.now() + 3600000, models };
      return models;
    },
    async distinct(column, filters) {
      const body = { ...filters, column };
      const key = JSON.stringify(body);
      const saved = cache.get(key);
      if (saved && saved.expires > Date.now()) return saved.values;
      const parsed = z
        .object({ data: z.array(z.union([z.string(), z.number(), z.null()])) })
        .parse(await post("/results/distinct", body));
      const values = [
        ...new Set(parsed.data.filter((v) => v !== null && String(v).trim() !== "").map(String)),
      ].sort();
      if (cache.size >= 500) cache.clear();
      cache.set(key, { expires: Date.now() + 300000, values });
      return values;
    },
    async exactRows(filters) {
      const payload = await post("/results/", {...filters, limit: 1000, offset: 0});
      return z.object({ data: z.array(rowSchema).max(1000) }).parse(payload).data.map(row => ({
        ...row, workspace_code: row.workspace_code ?? undefined,
      }));
    },
    async exactAvailabilityRows(filters) {
      // The upstream endpoint has been observed to ignore limit/offset.
      // Request one bounded scope; never accumulate or silently slice rows.
      const payload = await post("/results/", {
        ...filters, limit: MODEL_AVAILABILITY_ROW_LIMIT, offset: 0,
      });
      return z.object({ data: z.array(rowSchema).max(MODEL_AVAILABILITY_ROW_LIMIT) })
        .parse(payload).data.map(row => ({
          ...row, workspace_code: row.workspace_code ?? undefined,
        }));
    },
    async rows(filters) {
      const payload = await post("/results/", filters);
      const rows = z.object({ data: z.array(rowSchema).max(1000) }).parse(payload).data;
      return rows.map((row) => ({
        ...row,
        unit: canonicalUnit(row.unit),
        workspace_code: row.workspace_code ?? undefined,
      }));
    },
  };
}
