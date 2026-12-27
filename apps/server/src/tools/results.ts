import { z } from "zod";
import { config } from "../config.ts";
import type { Dimension, Filters, ModelProfile, ResultRow } from "../shared/types.ts";
import { canonicalUnit } from "./curation.ts";

export interface Results {
  distinct(dimension: Dimension, filters: Filters): Promise<string[]>;
  /** `saved` is told when the numbers were read, if the service does not answer and earlier ones serve. */
  rows(filters: Filters, saved?: (at: number) => void): Promise<ResultRow[]>;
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
  years: z.record(
    z.string(),
    // Some rows carry their numbers as text, and "" or "NaN" for a gap.
    z
      .union([z.number(), z.string(), z.null()])
      .transform((v) =>
        v === null || (typeof v === "string" && !v.trim()) || !Number.isFinite(Number(v))
          ? null
          : Number(v),
      ),
  ),
});

/** Totals that are never zero in a year a model ran. */
const totals = ["Primary Energy", "Final Energy", "Secondary Energy|Electricity", "Population", "GDP|PPP"];
const key = (r: Pick<ResultRow, "workspace_code" | "modelName">, year: string) =>
  `${r.workspace_code ?? ""}|${r.modelName}|${year}`;
/** Years a model did not run, though its results say 0: a total such as final energy is 0 there. */
export const yearsNotRun = (rows: ResultRow[]) =>
  new Set(
    rows
      .filter((r) => totals.includes(r.variable) && Object.values(r.years).some(Boolean))
      .flatMap((r) => Object.entries(r.years).flatMap(([y, v]) => (v === 0 ? [key(r, y)] : []))),
  );
/**
 * A 0 that stands for "no value" becomes one: in a year the model did not run, or alone between
 * two real values. Zeros that stay (a fuel phased out) or start a path (no price yet) are kept, and
 * so is a carbon price that drops to 0 in a year the model did run: a target can be met for free.
 */
export function withoutGaps<T extends ResultRow>(rows: T[], notRun: Set<string> = new Set()): T[] {
  return rows.map((row) => {
    const path = Object.entries(row.years)
      .filter(([, v]) => v !== null)
      .sort(([a], [b]) => Number(a) - Number(b));
    const gaps = path.filter(
      ([year, v], i) =>
        v === 0 &&
        (notRun.has(key(row, year)) ||
          (!row.variable.startsWith("Price|Carbon") && Boolean(path[i - 1]?.[1] && path[i + 1]?.[1]))),
    );
    if (!gaps.length) return row;
    return { ...row, years: { ...row.years, ...Object.fromEntries(gaps.map(([y]) => [y, null])) } };
  });
}

/** 15 tonnes of CO2 or 0.000015 EJ in a country is what a solver leaves behind, not a result. */
export function withoutDust<T extends ResultRow>(rows: T[]): T[] {
  return rows.map((row) => {
    const dust = /^EJ\b/.test(row.unit) ? 2e-5 : /^(Mt|GW)\b/.test(row.unit) ? 1e-4 : 0;
    if (!dust || !Object.values(row.years).some((v) => v && Math.abs(v) < dust)) return row;
    return { ...row, years: Object.fromEntries(Object.entries(row.years).map(([y, v]) => [y, v && Math.abs(v) < dust ? 0 : v])) };
  });
}

const tooSlow = (service: string) =>
  Object.assign(new Error(`${service} is taking too long to answer. Send the question again in a moment.`), { name: "TimeoutError" });

/**
 * Read bounded JSON within the time limit; redirects are refused. `service` names what is read, for
 * the person: too slow and not working are said apart. A fetch can lose its link to a signal once
 * the reply has begun, so every read is raced against the limit as well.
 */
async function readJson(service: string, url: string, init: RequestInit = {}): Promise<unknown> {
  const failed = (cause: unknown) => new Error(`${service} is not working right now. Send the question again later.`, { cause });
  const begun = Date.now();
  for (let second = false; ; second = true) {
    try {
      return await readOnce(service, url, init, config.apiTimeout - (Date.now() - begun));
    } catch (error) {
      if (!(error instanceof Passing)) throw error;
      // A busy service or a dropped link is often gone a moment later; a time-out is not tried again.
      if (second || Date.now() - begun + againMs >= config.apiTimeout) throw failed(error.cause);
      await new Promise((done) => setTimeout(done, againMs));
    }
  }
}
const againMs = 300;
/** A failure that a second try may mend: 429, 502, 503, 504 and links that broke. */
class Passing extends Error {}
async function readOnce(service: string, url: string, init: RequestInit, time: number): Promise<unknown> {
  const limit = new AbortController();
  const slow = tooSlow(service);
  const large = new Error("This query is too large. Choose a narrower study or variable.");
  const stopped = new Promise<never>((_, fail) =>
    limit.signal.addEventListener("abort", () => fail(slow), { once: true }),
  );
  stopped.catch(() => undefined);
  const timer = setTimeout(() => limit.abort(slow), time);
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
  try {
    const response = await Promise.race([
      fetch(url, { ...init, signal: limit.signal, redirect: "error" }),
      stopped,
    ]);
    if ([429, 502, 503, 504].includes(response.status)) {
      void response.body?.cancel().catch(() => undefined);
      throw new Passing(service, { cause: new Error(`HTTP ${response.status}`) });
    }
    if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);
    reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await Promise.race([reader.read(), stopped]);
      if (done) break;
      size += value.byteLength;
      if (size > config.maxResponseBytes) throw large;
      chunks.push(value);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch (error) {
    if (error === slow || error === large || error instanceof Passing) throw error;
    // Undici reports a link that broke or was refused as a TypeError.
    if (error instanceof TypeError && !/redirect/i.test(String((error.cause as Error | undefined)?.message ?? ""))) throw new Passing(service, { cause: error });
    throw new Error(`${service} is not working right now. Send the question again later.`, { cause: error });
  } finally {
    clearTimeout(timer);
    void reader?.cancel().catch(() => undefined);
  }
}
/** At most this many calls at once: more of them make the service time out. */
const atOnce = 6;
function gate(size: number) {
  let busy = 0;
  const waiting: (() => void)[] = [];
  return async <T>(work: () => Promise<T>): Promise<T> => {
    if (busy >= size) await new Promise<void>((go) => waiting.push(go));
    else busy++;
    try {
      return await work();
    } finally {
      // The place goes to the next in line, or is free.
      const next = waiting.shift();
      if (next) next();
      else busy--;
    }
  };
}
const copy = (rows: ResultRow[]) => rows.map((r) => ({ ...r, years: { ...r.years } }));
const restMs = 30_000;
const dayMs = 24 * 3600_000;

/**
 * Build a live API adapter; distinct values are kept for an hour per filter combination. Old lists,
 * and numbers read in the last day, still serve when the results service does not answer.
 */
export function liveResults(): Results {
  const cache = new Map<string, { expires: number; values: string[] }>();
  const read = new Map<string, { at: number; rows: ResultRow[] }>();
  const service = "The IAM PARIS results service";
  /** Set by a lookup that ran out of time while no other succeeded: until then none is sent. */
  let restUntil = 0;
  let probing = false;
  let lastAnswer = 0;
  /**
   * After a time-out lookups fail at once for half a minute, so that a turn waits for the limit
   * once and not at every step. Then one lookup is sent to see whether the service is back.
   */
  const inTurn = gate(atOnce);
  const post = (path: string, body: unknown) => inTurn(() => send(path, body));
  async function send(path: string, body: unknown): Promise<unknown> {
    if (restUntil && (probing || Date.now() < restUntil)) throw tooSlow(service);
    const probe = restUntil > 0;
    if (probe) probing = true;
    const begun = Date.now();
    try {
      const answer = await readJson(service, `${config.resultsUrl.replace(/\/$/, "")}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      lastAnswer = Date.now();
      restUntil = 0;
      return answer;
    } catch (error) {
      if (!(error instanceof Error && error.name === "TimeoutError")) {
        // An error that comes at once keeps nobody waiting.
        if (probe) restUntil = 0;
      } else if (probe || lastAnswer < begun) restUntil = Date.now() + restMs;
      throw error;
    } finally {
      if (probe) probing = false;
    }
  }
  const ran = new Map<string, { expires: number; years: Promise<Set<string>> }>();
  /** The years each model of a study did not run; none when that cannot be read. */
  const notRunIn = (code: string) => {
    const saved = ran.get(code);
    if (saved && saved.expires > Date.now()) return saved.years;
    const years = post("/results/", { workspace_code: [code], variable: totals, region: ["EU", "World", "WORLD", "EU27", "EU28", "CHN", "DEU"] })
      .then((payload) => yearsNotRun(z.object({ data: z.array(rowSchema) }).parse(payload).data.map((r) => ({ ...r, workspace_code: code }))))
      .catch(() => (ran.delete(code), new Set<string>()));
    ran.set(code, { expires: Date.now() + 3600000, years });
    return years;
  };
  let registry: { expires: number; models: ModelProfile[] } | undefined;
  return {
    /** Model profiles from the CMS, cached for an hour; the URL is fixed configuration. */
    async models() {
      if (registry && registry.expires > Date.now()) return registry.models;
      const url = `${config.modelsUrl}?limit=-1&filter[status][_eq]=active&fields=id,modelName,long_name,institute,model_type,description`;
      const data = z
        .object({ data: z.array(modelSchema).max(2000) })
        .parse(await readJson("The model registry", url)).data;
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
      const answer = await post("/results/distinct", body).catch((error: unknown) => {
        if (saved) return undefined;
        throw error;
      });
      if (!answer) return saved!.values;
      const parsed = z
        .object({ data: z.array(z.union([z.string(), z.number(), z.null()])) })
        .parse(answer);
      const values = [
        ...new Set(parsed.data.filter((v) => v !== null && String(v).trim() !== "").map(String)),
      ].sort();
      if (cache.size >= 3000) cache.clear();
      cache.set(key, { expires: Date.now() + 3600000, values });
      return values;
    },
    async rows(filters, old) {
      const key = JSON.stringify(filters);
      const saved = read.get(key);
      const payload = await post("/results/", filters).catch((error: unknown) => {
        if (saved && Date.now() - saved.at < dayMs) return undefined;
        throw error;
      });
      if (!payload) {
        old?.(saved!.at);
        return copy(saved!.rows);
      }
      const rows = z.object({ data: z.array(rowSchema).max(5000) }).parse(payload).data;
      const cleaned = rows.map((row) => ({
        ...row,
        unit: canonicalUnit(row.unit, row.variable),
        workspace_code: row.workspace_code ?? (filters.workspace_code?.length === 1 ? filters.workspace_code[0] : undefined),
      }));
      // Only results with a 0 among real values can have such gaps.
      const codes = [...new Set(cleaned.filter((r) => Object.values(r.years).some((v) => v === 0) && Object.values(r.years).some(Boolean)).flatMap((r) => r.workspace_code ?? []))];
      const notRun = new Set((await Promise.all(codes.map(notRunIn))).flatMap((s) => [...s]));
      const result = withoutDust(withoutGaps(cleaned, notRun));
      // The latest hundred; one answer can hold thousands of rows.
      read.delete(key);
      if (read.size >= 100) read.delete(read.keys().next().value!);
      read.set(key, { at: Date.now(), rows: copy(result) });
      return result;
    },
  };
}
