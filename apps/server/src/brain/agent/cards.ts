import type { Block, Card, Followup, Reply, Source } from "../../shared/types.ts";
import { apps, appCard } from "../../tools/apps.ts";
import { studies, studyCard } from "../../tools/studies.ts";
import { faqById, modelSheet, type Passage } from "../knowledge.ts";
import { lineOf, placesIn, type Request } from "../understand.ts";
import { excerpt } from "../write.ts";
import type { Evidence, NativeAnswer } from "./types.ts";

/** Pieces of a reply that every tool of the agent needs. */
export type Draft = Omit<Reply, "trace">;
export const say = (label: string, text = label): Followup => ({ label, text });
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const joined = (list: string[]) => (list.length < 2 ? (list[0] ?? "") : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`);
export const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const shown = (name: string) => name.replace(/_/g, "-");
export const studyByCode = (code?: string) => studies.find((s) => s.code === code);
export const bare = (question: string) => question.replace(/[?!.\s]+$/, "");

export function studyToCard(code: string, reason?: string): Card | undefined {
  const study = studyByCode(code);
  if (!study) return undefined;
  const card = studyCard(study, {});
  return { kind: "study", title: card.title, summary: card.summary, path: card.path, meta: [...card.projects, plural(study.models, "model")], reason };
}
export function modelToCard(id: string, reason?: string): Card | undefined {
  const sheet = modelSheet(id);
  return sheet && { kind: "model", title: sheet.name, summary: sheet.summary && excerpt(sheet.summary, 28), path: sheet.path, meta: [sheet.type, sheet.institute].filter((m): m is string => Boolean(m)), reason };
}
export function appToCard(id: number, words: string[] = []): Card | undefined {
  const app = apps.find((a) => a.id === id);
  if (!app) return undefined;
  const card = appCard(app, {}, words);
  return { kind: "tool", title: card.title, summary: excerpt(card.summary, 26), path: card.path, url: card.link, meta: [card.creator, card.year].filter((m): m is string => Boolean(m)) };
}
/** The page a passage is from, as a card. */
export function cardOf(e: Evidence, reason?: string): Card | undefined {
  if (e.app) return appToCard(Number(e.app));
  if (e.study && e.kind === "study") return studyToCard(e.study, reason);
  if (e.model) return modelToCard(e.model, reason);
  if (!e.path && !e.url) return undefined;
  return { kind: e.kind === "story" ? "story" : e.kind === "project" ? "project" : e.kind === "tool" ? "tool" : "page", title: e.title, summary: excerpt(e.text, 26), path: e.path, url: e.path ? undefined : e.url, reason };
}
export const uniqueCards = (cards: (Card | undefined)[]): Card[] => cards.filter((c, i, all): c is Card => Boolean(c) && all.findIndex((x) => x?.title === c!.title) === i);
export const cardsBlock = (items: Card[], title?: string, more?: { label: string; path: string }): Block[] => (items.length ? [{ type: "cards", items, ...(title ? { title } : {}), ...(more ? { more } : {}) }] : []);
export const passageOf = (e: Evidence): Passage => ({ id: e.id, kind: e.kind, title: e.title, heading: e.heading, text: e.text, path: e.path, url: e.url, study: e.study, model: e.model, project: e.project });
export const sourceOf = (e: Evidence, n = 1): Source => ({ n, title: e.title.replace(/_/g, " "), kind: e.kind, path: e.path, url: e.path ? undefined : e.url });

/** Ids of the models the last answer showed. */
export const modelsShown = (reply?: Partial<Reply>): string[] =>
  (reply?.blocks ?? []).flatMap((b) => (b.type === "cards" ? b.items : [])).flatMap((c) => /^\/models\/([^/?#]+)$/.exec(c.path ?? "")?.[1] ?? []);
/** A stored answer, when a passage is one. */
export function faqReply(id: string | undefined): Draft | undefined {
  const faq = id ? faqById(id) : undefined;
  return faq && { kind: "answer", headline: faq.headline, text: faq.text, sources: faq.sources, followups: faq.followups, blocks: [] };
}
export const faqIdOf = (e?: Evidence) => /^page:checked-(.+)$/.exec(e?.id ?? "")?.[1];

/** The request line the rules read at the next turn, so that they know the subject when they answer. */
export const lastOf = (act: Request["act"], topic: string, more: { study?: string; model?: string; places?: string[] } = {}): NativeAnswer["last"] => ({
  line: lineOf({ act, topic, places: more.places ?? [], models: more.model ? [modelSheet(more.model)?.name ?? ""].filter(Boolean) : [], scenarios: [], years: [], by: "rules", confidence: 1 }),
  study: more.study,
  model: more.model,
  places: more.places,
});

export function nextFor(e?: Pick<Evidence, "study" | "model" | "app" | "kind">, topic = "", question = ""): Followup[] {
  const study = studyByCode(e?.study);
  if (study) return [say("What did the study find?", `What did the study “${study.title}” find?`), say("Which models did it use?", `Which models are in the study “${study.title}”?`), say("Which scenarios?", `Which scenarios are in the study “${study.title}”?`)];
  const model = e?.model ? modelSheet(e.model) : undefined;
  if (model) return [say(`What does ${model.name} cover?`), ...(model.studies.length ? [say(`Which studies use ${model.name}?`)] : []), say("Which other models are there?", "Which models are on IAM PARIS?")];
  const short = topic && topic.split(/\s+/).length <= 4 ? topic : "";
  const [place] = placesIn(question).filter((p) => p !== "World");
  return [...(place ? [say(`CO2 emissions in ${place}`)] : []), ...(short ? [say(`Studies about ${short}`)] : []), say("What can I do here?"), say("Why do models give different results?")];
}
