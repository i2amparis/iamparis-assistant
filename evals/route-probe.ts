// Which act each single-turn development question is read as, against what its author expects.
import { readFileSync } from "node:fs";
import { complete } from "../apps/server/src/brain/llm.ts";
import { matchFaq } from "../apps/server/src/brain/knowledge.ts";
import { smallTalk } from "../apps/server/src/brain/talk.ts";
import { lineOf, understand } from "../apps/server/src/brain/understand.ts";
const file = JSON.parse(readFileSync(new URL("./questions/dev.json", import.meta.url), "utf8"));
const list = (file.single ?? file.singles ?? file.questions ?? file.cases ?? []).filter((q: any) => q.text);
const same: Record<string, string[]> = { data: ["data"], explain: ["define", "about", "howto", "trust", "study"], study: ["study"], studies: ["studies", "study"], model: ["model", "models"], tool: ["tools"], page: ["page", "howto"], platform: ["about", "howto", "trust", "page"], chat: ["chat"], off: ["offtopic", "chat"] };
let bad = 0;
for (const q of list) {
  const want = [q.expect?.act ?? []].flat();
  const talk = smallTalk(q.text), faq = matchFaq(q.text);
  const r = talk || faq ? undefined : await understand(q.text, undefined, complete, []);
  const got = r ? same[r.act] : talk ? ["chat", "offtopic", "about"] : ["about", "howto", "trust", "define", "page"];
  if (want.length && !want.some((w: string) => got.includes(w))) {
    bad++;
    console.log(`${q.text}\n     wants ${want} | ${r ? lineOf(r) : talk ? "TALK" : `FAQ ${faq!.faq.id}`}`);
  }
}
console.log(`${list.length - bad}/${list.length}`);
process.exit(0);
