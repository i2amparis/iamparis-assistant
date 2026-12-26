import { readFileSync } from "node:fs";
import type { Evidence } from "../agent/types.ts";
import { apps } from "../../tools/apps.ts";
import { faqList } from "../knowledge.ts";

/** A piece of evidence with what is searched but never shown. */
export type Entry = Omit<Evidence, "cover" | "rank"> & {
  /** Ways people ask for it. */
  questions?: string[];
  /** Other names, places, audiences. */
  terms?: string;
  /** Projects it belongs to, for the `project` filter. */
  projects?: string[];
  /** Section it was cut from, and its place there. */
  section: string;
  part: number;
};
type Passage = Omit<Evidence, "cover" | "rank"> & { questions?: string[] };
type Knowledge = {
  studies: Record<string, { title: string; path: string; projects?: string[]; demo?: boolean }>;
  models: Record<string, { projects?: string[] }>;
  passages: Passage[];
};
type Curated = {
  faqs: { id: string; study?: string; heading?: string; ask: string[] }[];
  findings: Record<string, { text: string }[]>;
  notes: { study: string; id: string; heading?: string; ask?: string[]; text: string }[];
};

const read = (name: string): unknown =>
  JSON.parse(readFileSync(new URL(`../../../../../data/${name}.json`, import.meta.url), "utf8"));

/** Evidence written for the agent. Its absence is normal; a broken file must not stop the server. */
function written(): Passage[] {
  try {
    const { passages } = read("evidence") as { passages?: Passage[] };
    return (passages ?? []).filter((p) => p.id && p.kind && p.title && p.text);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT")
      console.warn("data/evidence.json cannot be read; searching without it.");
    return [];
  }
}

/**
 * Everything the site says, one entry per passage, tool and stored answer. Passages and stored
 * answers have the ids searchKnowledge gives them; a tool is `app:<library id>`.
 */
export function loadCorpus(): Entry[] {
  const knowledge = read("knowledge") as Knowledge;
  const curated = read("faq") as Curated;
  const ofStudy = (study: string, id: string, text: string, ask?: string[], heading?: string) => {
    const { title, path, projects } = knowledge.studies[study];
    return {
      id: `study:${study}:checked-${id}`,
      kind: "study" as const,
      title,
      heading: heading ?? "Main findings",
      text,
      path,
      study,
      project: projects?.[0],
      questions: ask,
    };
  };
  const answers = new Map(faqList().map((faq) => [faq.id, faq]));
  const list: (Passage & { terms?: string })[] = [
    ...written(),
    ...knowledge.passages,
    ...Object.entries(curated.findings).map(([study, found]) =>
      ofStudy(study, "findings", found.map(({ text }) => text).join(" ")),
    ),
    ...curated.notes.map(({ study, id, text, ask, heading }) =>
      ofStudy(study, id, text, ask, heading),
    ),
    ...curated.faqs.map(({ id, study, ask, heading }): Passage => {
      const { headline, text, sources } = answers.get(id)!;
      const said = `${headline} ${text}`;
      if (study) return ofStudy(study, id, said, ask, heading);
      const page = sources.find(({ path }) => path) ?? sources[0];
      return {
        id: `page:checked-${id}`,
        kind: "page",
        title: page?.title ?? "IAM PARIS",
        text: said,
        path: page?.path,
        url: page?.url,
        questions: ask,
      };
    }),
    ...apps.map((app) => {
      const by = app.creator ? ` Made by ${app.creator}.` : "";
      return {
        id: `app:${app.id}`,
        kind: "tool" as const,
        title: app.title,
        heading: [...app.type, ...app.topic].join(", "),
        text: `${app.description.trim()}${by}`,
        path: app.path,
        url: app.link,
        app: String(app.id),
        terms: [...app.audiences, ...app.scales, ...app.geographies, app.project ?? ""].join(" "),
      };
    }),
  ];
  const ids = new Set<string>();
  const texts = new Set<string>();
  return list.flatMap((entry): Entry[] => {
    // The same words under the same title once, whichever file repeats them.
    const text = `${entry.title}|${entry.text}`.toLowerCase().replace(/\W+/g, " ");
    if (ids.has(entry.id) || texts.has(text)) return [];
    ids.add(entry.id);
    texts.add(text);
    const [, section, part] = entry.id.match(/^(.*?)(?:-(\d+))?$/)!;
    const projects = entry.study
      ? knowledge.studies[entry.study]?.projects
      : entry.model
        ? knowledge.models[entry.model]?.projects
        : undefined;
    return [
      {
        ...entry,
        projects: [...new Set([...(projects ?? []), ...(entry.project ? [entry.project] : [])])],
        section,
        part: Number(part ?? 1),
      },
    ];
  });
}
