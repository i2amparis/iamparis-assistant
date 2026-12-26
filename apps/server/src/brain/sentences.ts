/** The dot of an abbreviation as another sign of the same length, so that it ends no sentence. */
export const keepDots = (text: string) => text.replace(/\b(e\.g|i\.e|etc|vs|approx|No|Fig|et al)\./g, (m) => m.replace(/\./g, "\u2024"));
/**
 * The first sentence, and the rest. Abbreviations and decimals do not end a sentence. A source does,
 * whatever letter comes next, so that nothing can hide behind a sentence that is well supported.
 */
export function splitHeadline(text: string): [string, string] {
  const end = /(?:\[\d+\][.!?](?:\s*\[\d+\])*|[.!?](?:\s*\[\d+\])+)(?=\s+[^\s[])|[.!?](?=\s+[A-Z“"])/.exec(keepDots(text));
  if (!end) return [text.trim(), ""];
  const at = end.index + end[0].length;
  return [text.slice(0, at).trim(), text.slice(at).trim()];
}
/** The sentences of an answer, each with the citations that follow it. */
export const sentencesOf = (text: string) => {
  const out: string[] = [];
  for (let rest = text.trim(); rest; ) {
    const [one, more] = splitHeadline(rest);
    out.push(one);
    rest = more;
  }
  return out;
};
