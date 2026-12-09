/**
 * Source model names that differ only in letter case ("GCAM" in the net-zero study, "gcam" in
 * "Where is the world headed?") are different source models with different modelIds. A message
 * that names such a model without naming a study is not resolved by assuming a study: the
 * matching is case-insensitive, so the assumed study would silently decide which model is used.
 * The user is asked which study (and so which source model) is meant instead.
 */
import type { Option } from "../shared/types.ts";
import { workspaceOptions, workspaces } from "./catalog.ts";
import { findPhrase } from "./places.ts";
import type { Results } from "./results.ts";

export type ModelSource = { name: string; studies: string[] };
export type ModelCollision = { phrase: string; sources: ModelSource[] };

/** The first model name in `text` that several source models share up to letter case, if any. */
export async function modelCaseCollision(text: string, api: Pick<Results, "distinct">): Promise<ModelCollision | undefined> {
  const names = await api.distinct("modelName", {});
  const groups = new Map<string, string[]>();
  for (const name of names) {
    const key = name.toLocaleLowerCase("en");
    groups.set(key, [...(groups.get(key) ?? []), name]);
  }
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const span = findPhrase(text, group[0]);
    // "GCAM" inside "GCAM-PR 7.0" is another model's name, not this one.
    if (!span || /^[-_.][\p{L}\p{N}]/u.test(text.slice(span.end)) || /[\p{L}\p{N}][-_.]$/u.test(text.slice(0, span.start))) continue;
    const published = await Promise.all(
      workspaces.map(async (w) => [w.code, await api.distinct("modelName", { workspace_code: [w.code] })] as const),
    );
    const sources = [...group].sort().map((name) => ({
      name,
      studies: published.filter(([, models]) => models.includes(name)).map(([code]) => code),
    }));
    return { phrase: text.slice(span.start, span.end), sources };
  }
  return undefined;
}

/** One option per study that publishes one of the colliding source models. */
export function collisionOptions({ sources }: ModelCollision): Option[] {
  return sources.flatMap((s) =>
    s.studies.map((code) => {
      const study = workspaceOptions.find((o) => o.id === code);
      return { id: code, label: study?.label ?? code, detail: `source model ${s.name} · ${code}` };
    }),
  );
}

export function collisionQuestion({ phrase, sources }: ModelCollision): string {
  const listed = sources.map((s) => `${s.name} (${s.studies.join(", ") || "no study"})`).join(", ");
  return `“${phrase}” matches more than one source model: ${listed}. They are different models and are not merged. Which study do you mean?`;
}
