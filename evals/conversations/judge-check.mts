// How often judge() (apps/server/src/brain/relevance.ts) objects to replies that were judged by reading.
// No model and no server: it replays the saved transcripts, with the subject kept by brain/focus.ts.
//   node evals/conversations/judge-check.mts [--show good|weak|wrong|missed] [--part tune|second|test|content]
// The conversations were all read while the rules were made, in three steps; their counts flatter.
// The measure is evals/content fresh4 to fresh6: other questions, judged before this check existed.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { focusFrom, missed, resolveFocus } from "../../apps/server/src/brain/focus.ts";
import { judge } from "../../apps/server/src/brain/relevance.ts";
import type { Conversation, PageContext, Reply } from "../../apps/server/src/shared/types.ts";

type Verdict = "good" | "weak" | "wrong";
type Turn = { said: string; reply?: Reply };
type Saved = { id: string; context?: PageContext; log: Turn[] };
const at = (path: string) => new URL(path, import.meta.url);
const read = (path: string) => JSON.parse(readFileSync(at(path), "utf8"));
const arg = (name: string) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined);
const show = arg("--show");
const showPart = arg("--part") ?? "tune";

/** Folder, verdict file, key in it, name of the set. */
const sources: [string, string, string | undefined, string][] = [
  ["transcripts-first", "judgements", undefined, "conversations"],
  ["transcripts", "judgements-2", undefined, "conversations"],
  ["transcripts-3", "judgements-3", undefined, "conversations"],
  ["transcripts-unseen", "judgements-unseen", undefined, "unseen"],
  ["transcripts-unseen-2/on", "judgements-unseen-2", "on", "unseen-2"],
  ["transcripts-unseen-2/off", "judgements-unseen-2", "off", "unseen-2"],
  ["transcripts-unseen-3/on", "judgements-unseen-3", "on", "unseen-3"],
  ["transcripts-unseen-3/off", "judgements-unseen-3", "off", "unseen-3"],
  ["transcripts-unseen-4", "judgements-unseen-4", "on", "unseen-4"],
];
type Row = { part: "tune" | "second" | "test"; set: string; verdict: Verdict; flagged: boolean; own: boolean };
const rows: Row[] = [];
const seen = new Set<string>();
for (const [folder, file, key, set] of sources) {
  if (!existsSync(at(folder))) continue;
  const judgements = key ? read(`${file}.json`)[key] : read(`${file}.json`);
  for (const name of readdirSync(at(folder)).filter((f) => /^c\d+\.json$/.test(f))) {
    const saved = read(`${folder}/${name}`) as Saved;
    const verdicts = judgements[saved.id] as Verdict[] | undefined;
    if (!verdicts) continue;
    const part = (["tune", "second", "tune", "test"] as const)[Number(saved.id.slice(1)) % 4];
    const conversation: Conversation = { id: saved.id, title: "", messages: [], focus: [] };
    for (const [i, { said, reply }] of saved.log.entries()) {
      if (!reply) continue;
      const { focus, earlier } = resolveFocus(said, conversation, saved.context);
      // The full question, where the assistant wrote one: that is what the check gets in a turn.
      const rewritten = reply.trace?.find((t) => t.subject === "rewrite" && t.choice === "full")?.options[0].label;
      const question = rewritten ?? said;
      const verdict = judge(question, reply, focus);
      const next = focusFrom(reply, undefined, focus);
      conversation.messages.push({ id: `${i}q`, role: "user", text: said }, { id: `${i}a`, role: "assistant", text: reply.text, reply });
      conversation.focus = [...earlier, ...(next ? [next] : [])].slice(-5);
      // Rounds on the same questions often gave the same reply: it counts once.
      const same = `${saved.id}.${i} ${said} ${reply.headline} ${reply.text}`;
      if (seen.has(same) || !verdicts[i]) continue;
      seen.add(same);
      const flagged = verdict.verdict !== "same";
      const row: Row = { part, set, verdict: verdicts[i], flagged, own: missed(reply) };
      rows.push(row);
      const wanted = show === "missed" ? row.verdict === "wrong" && !flagged : show === row.verdict && flagged && !row.own;
      if (wanted && part === showPart) console.log(`${folder} ${saved.id}.${i + 1} [${row.verdict}] ${question}\n   ${focus ? `(${focus.kind} ${focus.title}) ` : ""}${reply.kind}: ${reply.headline?.slice(0, 160)}\n   ${verdict.verdict}: ${verdict.missing.join("; ")} | ${verdict.reason}`);
    }
  }
}
const share = (list: Row[], test: (r: Row) => boolean) => `${String(list.filter(test).length).padStart(4)} of ${String(list.length).padEnd(4)}${list.length ? `${String(Math.round((100 * list.filter(test).length) / list.length)).padStart(3)}%` : ""}`;
const table = (title: string, list: Row[]) => {
  console.log(`\n${title}`);
  for (const v of ["good", "weak", "wrong"] as const) {
    const of = list.filter((r) => r.verdict === v);
    // Where the reply itself says that it has no answer, the check only agrees with it.
    const others = of.filter((r) => !r.own);
    console.log(`  ${v.padEnd(6)} flagged ${share(of, (r) => r.flagged)}   without replies that say so themselves ${share(others, (r) => r.flagged)}`);
  }
};
const [read1, read2, read3] = ["tune", "second", "test"].map((p) => rows.filter((r) => r.part === p));
table("Read while tuning: c02, c04, c06...", read1);
table("Read after a first count: c01, c05, c09...", read2);
table("Read after a second count, which gave 13% of the good: c03, c07, c11...", read3);
table("All conversations", rows);

/** Single questions with their follow-ups (evals/content): the verdicts are in its verdicts.md, by the weak and wrong ones. */
const lists = readFileSync(at("../content/verdicts.md"), "utf8").replace(/\r/g, "");
const ids = (from: string, until: string) => {
  const part = lists.slice(lists.indexOf(from), lists.indexOf(until, lists.indexOf(from)));
  const of = (word: string, stop: string) => {
    const start = part.search(new RegExp(`\\b${word}:`));
    const end = part.indexOf(stop, start);
    return part.slice(start, end < 0 ? undefined : end).match(/\b[knr]\.[a-z]\d+(\.\d)?/g) ?? [];
  };
  return { weak: of("Weak", "Wrong:"), wrong: of("Wrong", "\n\n") };
};
const singles: Row[] = [];
for (const [name, from, until] of [["fresh4", "| fresh4 |", "The worst is"], ["fresh5", "## fresh5, after", "This is no better"], ["fresh6", "## fresh6", "## Development set"]] as const) {
  const { weak, wrong } = ids(from, until);
  let conversation: Conversation = { id: "", title: "", messages: [], focus: [] };
  for (const { id, text, reply } of read(`../content/results/${name}.json`) as { id: string; text: string; reply?: Reply }[]) {
    const [, start, n] = /^(\w\.\w+)\.(\d+)$/.exec(id)!;
    if (!reply) continue;
    if (conversation.id !== start) conversation = { id: start, title: "", messages: [], focus: [] };
    const listed = (list: string[]) => list.includes(id) || (n === "1" && list.includes(start));
    const verdict: Verdict = listed(wrong) ? "wrong" : listed(weak) ? "weak" : "good";
    const { focus, earlier } = resolveFocus(text, conversation);
    const found = judge(text, reply, focus);
    const next = focusFrom(reply, undefined, focus);
    conversation.messages.push({ id: `${id}q`, role: "user", text }, { id: `${id}a`, role: "assistant", text: reply.text, reply });
    conversation.focus = [...earlier, ...(next ? [next] : [])].slice(-5);
    singles.push({ part: "test", set: name, verdict, flagged: found.verdict !== "same", own: missed(reply) });
    if (show === verdict && showPart === "content" && found.verdict !== "same") console.log(`${name} ${id} [${verdict}] ${text}\n   ${reply.kind}: ${reply.headline?.slice(0, 160)}\n   ${found.reason}`);
  }
}
table("MEASURE: evals/content fresh4 to fresh6, whose replies were not read for this", singles);
