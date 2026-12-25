import type { Decision } from "../shared/types.ts";
import { knownRegions, matchOption, mentions, projectLabel } from "../tools/catalog.ts";
import { namedFacets } from "../tools/studies.ts";
import { asksForTool } from "../turn/apps.ts";
import type { Complete } from "./llm.ts";
import { modelIndex } from "./knowledge.ts";
import { understandPrompt } from "./prompts.ts";
import { candidatePaths, enrich } from "./variables.ts";

export const acts = [
  "data",
  "explain",
  "study",
  "studies",
  "model",
  "tool",
  "page",
  "platform",
  "chat",
  "off",
] as const;
export type Act = (typeof acts)[number];
export const asks = [
  "trend",
  "value",
  "highest",
  "lowest",
  "compare",
  "when",
  "agreement",
] as const;
export type AskKind = (typeof asks)[number];
/** What a message asks for, as the model or the wording rules read it. */
export type Request = {
  act: Act;
  ask?: AskKind;
  topic: string;
  places: string[];
  models: string[];
  scenarios: string[];
  years: string[];
  /** Who read it, and how sure the model was of the act. */
  by: "model" | "rules";
  confidence: number;
};

const list = (field = "") =>
  field
    .split(",")
    .map((v) => v.trim())
    .filter((v) => v && v !== "-");
const clean = (field = "") => (field.trim() === "-" ? "" : field.trim());

/** Every year the text names; "2030-2050" and "from 2030 to 2050" as each year between. */
export function yearsIn(text: string): string[] {
  const range = text.match(
    /\b((?:19|20|21)\d{2})\s*(?:to|through|until|till|and|[-–])\s*((?:19|20|21)\d{2})\b/i,
  );
  if (range && /\band\b/i.test(range[0]) && !/\bbetween\b/i.test(text))
    return [range[1], range[2]];
  if (range) {
    const [start, end] = [Number(range[1]), Number(range[2])].sort((a, b) => a - b);
    if (end - start <= 200)
      return Array.from({ length: end - start + 1 }, (_, i) => String(start + i));
  }
  return [...new Set(text.match(/\b(?:19|20|21)\d{2}\b/g) ?? [])];
}

/** The line the model writes and reads back: "data | trend | CO2 emissions | EU | - | - | 2050". */
export function lineOf(r: Request): string {
  const years =
    r.years.length > 2 ? `${r.years[0]}-${r.years.at(-1)}` : r.years.join(", ");
  return [r.act, r.ask, r.topic, r.places.join(", "), r.models.join(", "), r.scenarios.join(", "), years]
    .map((v) => v || "-")
    .join(" | ");
}

export function parseLine(line: string, confidence = 1): Request | undefined {
  const [act, ask, topic, places, models, scenarios, years] = line.split("|").map((v) => v.trim());
  if (!(acts as readonly string[]).includes(act) || topic === undefined) return undefined;
  return {
    act: act as Act,
    ask: (asks as readonly string[]).includes(ask) ? (ask as AskKind) : undefined,
    topic: clean(topic),
    places: list(places),
    models: list(models),
    scenarios: list(scenarios),
    years: yearsIn(years ?? ""),
    by: "model",
    confidence,
  };
}

const wordsOf = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
/** Models named in the text by full or family name ("TIAM" for TIAM-Grantham), as typed. */
export function modelsNamed(text: string): string[] {
  const said = new Set(wordsOf(text));
  // Family names that are also everyday words count only in capitals.
  const everyday = new Set(["message", "aim", "muse", "image", "remind", "times", "mario", "prime"]);
  const families = new Set(modelIndex().map((m) => m.name.split(/[\s_-]/)[0]));
  return [...families].filter((f) => {
    const low = f.toLowerCase();
    if (low.length < 3 || !said.has(low)) return false;
    return !everyday.has(low) || new RegExp(`\\b${f}\\b`).test(text) || wordsOf(text).length <= 4;
  });
}

const dataWords =
  /\b(emission|emit|co2|carbon|ghg|greenhouse|methane|energy|electric|power|generation|capacity|solar|wind|nuclear|coal|oil|gas|hydrogen|biomass|gdp|population|price|investment|demand|consumption|temperature|warming|ccs)/i;

/** Read a message by its wording alone: used without a model, and to correct one. */
export function byRules(text: string, before?: Request): Request {
  const t = text.toLowerCase();
  const places = knownRegions.filter((r) => matchOption([r], text)).map((r) => r.detail ?? r.id);
  if (!places.length && /\b(eu|europe|european union)\b/i.test(text)) places.push("EU");
  if (!places.length && /\b(world|global|globally|worldwide)\b/i.test(text)) places.push("World");
  const models = modelsNamed(text);
  const years = yearsIn(text);
  const ask: AskKind = /\b(highest|most|largest|biggest|top|max\w*)\b/.test(t)
    ? "highest"
    : /\b(lowest|least|smallest|min\w*)\b/.test(t)
      ? "lowest"
      : /\b(when|reach|by when|peak)\b/.test(t)
        ? "when"
        : /\b(agree|disagree|differ)\b/.test(t)
          ? "agreement"
          : /\b(compare|versus|vs|than|difference)\b/.test(t)
            ? "compare"
            : years.length === 1
              ? "value"
              : "trend";
  const topic = t
    .replace(/[?!.,]/g, " ")
    .replace(
      /\b(show|me|the|a|an|in|for|of|what|is|are|how|does|do|will|please|to|and|by|under|compare|plot|chart|graph|give|with|which|about|tell|us|i|want|need|see)\b/g,
      " ",
    )
    .replace(/\s+/g, " ")
    .trim();
  const base: Omit<Request, "act"> = {
    ask,
    topic,
    places,
    models,
    scenarios: [
      /\bcurrent polic/.test(t) && "current policies",
      /\b(ndcs?|pledges)\b/.test(t) && "NDC pledges",
      /\bbaseline\b/.test(t) && "baseline",
      /\bnet[- ]zero scenario/.test(t) && "net zero",
    ].filter((s): s is string => Boolean(s)),
    years,
    by: "rules",
    confidence: 0,
  };
  const act = (a: Act): Request => ({ ...base, act: a, ask: a === "data" ? ask : undefined });
  if (/^\s*(hi|hello|hey|thanks?|thank you|bye|good (morning|evening|afternoon))\b/.test(t))
    return act("chat");
  if ((asksForTool(text) || /\b(maps?|dashboards?|games?|datasets?)\b/.test(t)) && !/\bstud(y|ies)\b/.test(t)) return act("tool");
  if (/\bstudies\b|\bi (work|am|advise)\b|\bi'm\b/.test(t)) return act("studies");
  if (/\bstudy\b/.test(t)) return act("study");
  const definition = /^\s*(what('s| is| are| does)|define|explain|why|meaning)\b/.test(t);
  if (/\bmodels?\b/.test(t) && !dataWords.test(t)) return act("model");
  if (models.length && !dataWords.test(t)) return act("model");
  if (/\b(where|open|go to|take me|page)\b/.test(t) && !dataWords.test(t)) return act("page");
  if (dataWords.test(t) && !(definition && !places.length && !years.length)) return act("data");
  if (definition) return act("explain");
  if (before?.act === "data" && (places.length || years.length || models.length || base.scenarios.length))
    return {
      ...before,
      places: places.length ? places : before.places,
      years: years.length ? years : before.years,
      models: models.length ? models : before.models,
      scenarios: base.scenarios.length ? base.scenarios : before.scenarios,
      by: "rules",
      confidence: 0,
    };
  if (places.length) return act("data");
  return act("explain");
}

/** Wording that adds to what is shown rather than replacing it. */
export const adds = /^\s*(and )?(also )?(add|include|plus|compare (it |this |that )?(with|to))\b|\bas well\b/i;

/**
 * Correct what a small model is known to get wrong, by facts it cannot know: a model, place or
 * year that neither the message nor the request before it contains was made up from the examples.
 */
export function guard(read: Request, text: string, before?: Request): Request {
  const out = { ...read };
  const earlier = before ? lineOf(before).toLowerCase() : "";
  const known = (name: string) => {
    const family = name.toLowerCase().split(/[\s_-]/)[0];
    return wordsOf(text).some((w) => w.startsWith(family) || family.startsWith(w) && w.length > 3) || earlier.includes(family);
  };
  out.models = read.models.filter(known);
  out.years = read.years.length ? read.years : yearsIn(text);
  const typed = yearsIn(text);
  if (out.years.length && !typed.length && !(before?.years.length))
    out.years = [];
  // "until 2030", "up to 2040" ask for a path, not for one year.
  if (typed.length === 1 && /\b(until|till|up to|through|by the end of)\b/i.test(text) && out.ask !== "when") {
    out.ask = out.ask === "value" ? "trend" : out.ask;
    out.years = Array.from({ length: Number(typed[0]) - 2000 + 1 }, (_, i) => String(2000 + i));
  }
  if (out.act === "data" && !out.ask) out.ask = typed.length === 1 ? "value" : "trend";
  if (out.act === "data" && out.ask === "value" && out.years.length !== 1) out.ask = "trend";
  // "Net zero emissions in the EU in the net zero study" wants the numbers, not the summary.
  if (
    out.act === "study" &&
    out.places.length &&
    candidatePaths(text).length &&
    !/\b(find|found|findings?|conclu\w+|say|says|said|about|which|what)\b/i.test(text)
  )
    Object.assign(out, { act: "data", ask: "trend" });
  const measured = candidatePaths(text).length > 0;
  const howTo = /^\s*(how (do|can|to|would|should) |i (want|need|tried|assigned)\b.*\b(upload|batch|report))/i.test(text);
  if (howTo && ["tool", "model", "studies"].includes(out.act) && !out.models.length && !measured) out.act = "platform";
  // A ranking, a chart or a place turns models, tools and pages with a quantity into data.
  const ranked = /\b(most|highest|largest|biggest|max\w*)\b/i.test(text) ? "highest" : /\b(least|lowest|smallest|min\w*)\b/i.test(text) ? "lowest" : undefined;
  if (measured && !/\b(tools?|apps?|maps?|games?|datasets?|stud(y|ies)|market model|cover\w*|include\w*)\b/i.test(text)) {
    const drawn = /\b(graphs?|charts?|plots?|curves?|trends?)\b/i.test(text);
    if ((out.act === "tool" || out.act === "page") && (out.places.length || drawn)) Object.assign(out, { act: "data", ask: "trend" });
    if (out.act === "model" && (ranked || (modelsNamed(text).length && byRules(text).places.length))) {
      const topic = candidatePaths(out.topic).length ? out.topic : byRules(text).topic.replace(new RegExp(`\\b(${modelsNamed(text).join("|") || "~"})\\b`, "gi"), "");
      Object.assign(out, { act: "data", ask: ranked ?? "compare", topic, places: byRules(text).places, models: modelsNamed(text) });
    }
  }
  if (out.act === "model" && !out.models.length && /\bstudy\b/i.test(text)) out.act = "study";
  // "Model" is the act a small model falls back to; without the word or a name it is not one.
  if (out.act === "model" && !out.models.length && !/\bmodels?\b|\bmodell/i.test(text) && !before?.models.length)
    Object.assign(out, measured && byRules(text).places.length ? { act: "data", ask: "trend" } : { act: "study" });
  if (out.act === "platform" && /\bmodels\b/i.test(text) && !howTo && !/\b(upload|add|accura\w+|trust|reliab\w+|results?)\b/i.test(text)) out.act = "model";
  if (/\bpeer[- ]review|\bharmoni[sz]/i.test(text) && out.act !== "study") out.act = "platform";
  if (out.act === "study" && /\bprojects?\b/i.test(text) && !/\bstud(y|ies)\b/i.test(text)) out.act = "platform";
  // Only a place: what is known about it.
  if (["page", "explain"].includes(out.act) && wordsOf(text).length <= 3 && byRules(text).places.length && !measured)
    Object.assign(out, { act: "studies", topic: "", places: byRules(text).places });
  // "What does GCAM project for wind globally" is about its results, not about the model.
  if (
    out.act === "model" &&
    out.models.length &&
    candidatePaths(out.topic).length &&
    (out.places.length || /\b(project(s|ed)?|expects?|predicts?|foresees?|globally|worldwide)\b/i.test(text))
  )
    Object.assign(out, { act: "data", ask: "trend" });
  if (out.act === "data") {
    out.topic = enrich(out.topic, text);
    // "Add Germany", "also under NDC pledges": what was there stays.
    if (before?.act === "data" && adds.test(text)) {
      if (typed.length === 0) out.years = before.years;
      out.places = [...new Set([...before.places, ...out.places])];
      if (before.models.length) out.models = [...new Set([...before.models, ...out.models])];
      if (before.scenarios.length) out.scenarios = [...new Set([...before.scenarios, ...out.scenarios])];
    }
  }
  // A named project is not a model ("who is behind DECIPHER").
  if (out.act === "model" && !modelsNamed(text).length) {
    const project = namedFacets("project", text)[0];
    if (project) return { ...out, act: "platform", topic: `${projectLabel(project.id)} project`, models: [] };
  }
  // Scenario codes in the topic belong to the scenarios.
  if (out.act === "model" && /\bscenarios?\b/i.test(text) && !out.models.length && !mentions(text, "model"))
    out.act = "explain";
  return out;
}

/** Read a message with the local model, falling back to wording rules when it cannot answer. */
export async function understand(
  text: string,
  before: Request | undefined,
  write: Complete | undefined,
  trace: Decision[],
): Promise<Request> {
  const started = performance.now();
  const step = (r: Request, extra: Partial<Decision>) =>
    trace.push({
      subject: "request",
      question: "What does the message ask for?",
      options: [{ id: r.act, label: lineOf(r) }],
      choice: r.act,
      probabilities: {},
      ms: Math.round(performance.now() - started),
      source: "policy",
      outcome: "accepted",
      state: text,
      ...extra,
    });
  if (write)
    try {
      const done = await write({
        system: understandPrompt,
        user: `${before ? `Before: ${lineOf(before)}\n` : ""}Message: ${text.slice(0, 700).replace(/\s*\n+\s*/g, " ")}`,
        prefill: "Line:",
        stop: ["\n"],
        maxTokens: 70,
      });
      const read = parseLine(done.text, done.confidence);
      if (read) {
        const request = guard(read, text, before);
        step(request, {
          source: "ollama",
          model: done.model,
          confidence: done.confidence,
          probabilities: { [read.act]: done.confidence },
          tokens: done.tokens,
          reason: `The model wrote: ${done.text}`,
        });
        return request;
      }
    } catch {
      // Not reachable or too slow: the rules below still answer.
    }
  const request = byRules(text, before);
  step(request, { reason: "Read by wording rules; the local model was not available." });
  return request;
}
