import { namedApps } from "../../tools/apps.ts";
import type { Entry } from "./corpus.ts";

/** Model names that are also words: "how many times" does not ask about TIMES. As in ../knowledge.ts. */
const ORDINARY = new Set(
  "atom chance dice euro forecast gem leap manage maple muse open times diva mario remind eu image witch message ices 42".split(
    " ",
  ),
);
const plain = (text: string) => ` ${(text.toLowerCase().match(/[a-z0-9]+/g) ?? []).join(" ")} `;
type Name = { key: "model" | "study" | "project"; id: string; full: string; family?: string };

/**
 * What a question names outright: a model, study or project by its name, a tool of the library. The
 * longest name wins ("CLEWs Kenya" before "CLEWs"). Entries about something named come first, those
 * about another thing of the same kind later.
 */
export function createNames(entries: Entry[]) {
  const names = new Map<string, Name>();
  for (const entry of entries)
    for (const key of ["model", "study", "project"] as const)
      if (entry[key] && entry.kind === key && !names.has(`${key}:${entry[key]}`))
        names.set(`${key}:${entry[key]}`, {
          key,
          id: entry[key],
          full: plain(entry.title),
          family: key === "model" ? entry.title.split(/[\s_-]/)[0] : undefined,
        });
  const list = [...names.values()].filter(({ full }) => full.trim());
  return (query: string) => {
    const said = plain(query);
    const meant = (name: string) =>
      !ORDINARY.has(name.toLowerCase()) ||
      new RegExp(
        `\\b(${name.toUpperCase()}|${name} model|model ${name}|model called ${name})\\b`,
      ).test(query);
    const full = list.filter((n) => said.includes(n.full) && meant(n.full.trim()));
    const found = full.filter(
      (n) => !full.some((o) => o !== n && o.full !== n.full && o.full.includes(n.full)),
    );
    const families = new Set(found.flatMap(({ family }) => (family ? [family.toLowerCase()] : [])));
    for (const n of list)
      if (
        n.family &&
        n.family.length > 2 &&
        !families.has(n.family.toLowerCase()) &&
        said.includes(` ${n.family.toLowerCase()} `) &&
        meant(n.family)
      )
        found.push(n);
    const ids = (key: Name["key"]) =>
      new Set(found.filter((n) => n.key === key).map(({ id }) => id));
    return {
      model: ids("model"),
      study: ids("study"),
      project: ids("project"),
      app: new Set(namedApps(query).map(({ app }) => String(app.id))),
    };
  };
}
