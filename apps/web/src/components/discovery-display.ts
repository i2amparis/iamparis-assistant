import type { DiscoveryOption } from "../../../server/src/integrations/discovery-v1/schema.ts";

// Match the mapper's control/format character policy; never alter the source payload.
export function displayIdentifier(value: string): string {
  return value.replace(/[\p{Cc}\p{Cf}]/gu,
    ch => "\\u{" + ch.codePointAt(0)!.toString(16) + "}");
}

/** Literal, case-insensitive search over the complete result, in source order. */
export function searchDiscoveryOptions(options: readonly DiscoveryOption[], search: string): DiscoveryOption[] {
  const query = search.trim().toLowerCase();
  return options.filter(o => !query || [o.value, o.label, displayIdentifier(o.value), displayIdentifier(o.label)]
    .some(value => value.toLowerCase().includes(query)));
}
