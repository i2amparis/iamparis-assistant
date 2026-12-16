/** Exclusive local row bound for model availability, independent of scientific binding.
 * The existing response-byte and timeout guards still apply.
 * This is a resource bound, not an upstream completeness guarantee.
 */
export const MODEL_AVAILABILITY_ROW_LIMIT = 10_000;
