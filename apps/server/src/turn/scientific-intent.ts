/** Recognise the operation in a fully labelled single-series scientific request.
 * This is a syntactic intent, not verified scope, provenance or a calculation.
 * Inspect the question clause only: catalogue labels can contain operation words.
 */
export type ScientificOperation = "value" | "absolute_change" | "percentage_change" | "direction" | "maximum";
export type ScientificIntent = { operation: ScientificOperation; startYear: number; endYear: number };

export function scientificIntent(text: string): ScientificIntent | undefined {
  const scoped = /^\s*(?:in\s+workspace\s+|workspace(?:_code)?\s*[:=]\s*)[^,\r\n]+,\s*for\s+model\s+[^,\r\n]+,\s*scenario\s+[^,\r\n]+,\s*variable\s+[^,\r\n]+,\s*region\s+[^,\r\n]+,\s*in\s+source\s+unit\s+[^:\r\n]+:\s*([^\r\n]+?)\s*$/i.exec(text);
  if (!scoped) return undefined;
  const question = scoped[1].trim().replace(/[?.!]$/, "").trim();
  const patterns: [ScientificOperation, RegExp][] = [
    ["value", /^what\s+is\s+the\s+value\s+in\s+((?:19|20|21|22)\d{2})$/i],
    ["absolute_change", /^what\s+is\s+the\s+absolute\s+change\s+from\s+((?:19|20|21|22)\d{2})\s+to\s+((?:19|20|21|22)\d{2})$/i],
    ["percentage_change", /^what\s+is\s+the\s+percentage\s+change\s+from\s+((?:19|20|21|22)\d{2})\s+to\s+((?:19|20|21|22)\d{2})$/i],
    ["direction", /^does\s+the\s+value\s+increase,\s*decrease\s+or\s+stay\s+unchanged\s+between\s+((?:19|20|21|22)\d{2})\s+and\s+((?:19|20|21|22)\d{2})$/i],
    ["maximum", /^what\s+is\s+the\s+maximum\s+reported\s+value\s+between\s+((?:19|20|21|22)\d{2})\s+and\s+((?:19|20|21|22)\d{2}),\s*inclusive$/i],
  ];
  for (const [operation, pattern] of patterns) {
    const match = pattern.exec(question);
    if (match) return { operation, startYear: Number(match[1]), endYear: Number(match[2] ?? match[1]) };
  }
  return undefined;
}

export function scientificIntentUnavailable(intent: ScientificIntent): string {
  return `Recognized scientific operation: ${intent.operation} (${intent.startYear === intent.endYear ? intent.startYear : `${intent.startYear}–${intent.endYear}`}). No calculation was performed: exact series binding and verified computation are not enabled for this request yet. The data service was not queried. Previous query and pending choices are unchanged.`;
}
