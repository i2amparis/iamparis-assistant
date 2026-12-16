# Phase 4G.6e.5e.3 — Complete read-only Discovery display

Baseline: `2cbb17a`, reconstructed from the checksummed `c3a7ef0` source export and the two concurrent ownership patches. The frozen candidate SHA-256 remains `7b372e81eeddc79a9c8f879c4e919bdab1812600824eb21a0beb50f4d56217e1`.

## Design

- Keep the mapper's bounded 20-option plain-text preview and explicitly state that the structured result carries the full list. No contract, routing, filters, time scope, count semantics, cache, or state changes.
- `Reply.discovery` is optional, typed, read-only availability metadata, not `Reply.options` or pending selection state. The browser uses it for current and historical answer cards, including previously persisted results. The list is collapsible and renders every matched entry (up to the API's 500 limit); no additional API request or action is sent. Search is literal and case-insensitive over labels and source IDs, retaining order and counts. Search is local per result, reset on a new request ID. Same labels with different source IDs remain separate. Control and format characters are escaped only for display, not in the stored identity.
- Separate provenance disclosure includes engine/schema version, snapshot ID, cache timestamp, source digest and distinct matched series count. Scope/time remain in the mapper's text. No-data has provenance but no options browser. Errors/native answers do not gain an availability panel. Year counts may overlap; counts are not observed values.

## Validation

On the reconstructed source, Node 22.16 passed 392/392 standalone Discovery tests (384 prior plus 8 new), with the original frozen candidate bytes. A strict TypeScript check of mapper/shared types/display helper/new Node test passed using the installed Node type declarations. TSX transpilation reported no syntax diagnostics. Full repository typecheck, React render tests and Vite build need the actual repository dependencies. No browser interaction has been run here.

Run `node --experimental-strip-types --test integration/discovery-*.node-check.ts`, `pnpm typecheck`, `pnpm exec vitest run apps/web/src/components/discovery-reply.test.tsx`, `pnpm test`, `pnpm build`, and `git diff --check`. Expected offline counts: 392 standalone, 11 frontend static render tests, 222 full regression passed and 7 live tests skipped (assuming unchanged suite inventory). No real Discovery calls are needed for these checks.

Browser acceptance (separate real browser validation): open a 101-option answer, expand Browse all, verify 101 rows and final raw ID, search for a late label/ID, clear search, search for a nonexistent literal, inspect provenance, reload and inspect a historical answer, check keyboard access and narrow viewport. Confirm no request on expand/search and no change of conversation state. An existing native choice must retain its old selection behavior. Verify 500-item boundary, no_data, and sanitized failures. Do not equate complete rendering of a returned list with full dataset coverage or official benchmark accuracy.
