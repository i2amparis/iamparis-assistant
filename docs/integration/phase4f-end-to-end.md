# Phase 4F — HTTP, persistence and frontend boundary tests

Baseline: local `20c6b3f` (Phase 4E); Python `882c936`. Test-only changes. No production routing, database migration, dependencies, configuration or deployment changes. No push.

## Automated checks

- Eight offline HTTP integration cases execute the real Hono application via `app.request` (Request/Response, no TCP). Native analysis is created through a real POST turn with deterministic native Results/classifier. No draft or result is inserted directly into the database. Python transport is mocked. Checks include exact outgoing scope, no session credentials on the Python request, active routing, no native calls during successful delegation, read-only state, real file-backed SQLite close/reopen before and after discovery, session isolation, `no_data`, invalid digest, explicit transport fallback, disabled/ambiguous/stale context, invalid HTTP request and overlapping turns.
- Three React server-render tests check the actual ReplyCard using real mapped replies. No data table, action link, input or pending option button must be rendered for these replies. This is static rendering, not a browser interaction test. `pnpm build` additionally verifies the existing web build.
- One opt-in live TCP case starts the real Hono server on an ephemeral loopback port and uses actual HTTP fetch for create/turn/read. It runs the real handler and file-backed SQLite, then calls the real Python API. Native Results and classifier remain deterministic fixtures, so this is not a live upstream-native or model-classifier evaluation. It checks read-only preservation, routing, provenance and presence of known years 2030/2050; it does not assert numerical equivalence or dataset parity. The log `PHASE4F-LIVE-HTTP` contains the validated trace and provenance without API credentials.

## Run

With feature flags off, `pnpm test` should run 133 passing tests (122 existing + 11 new offline cases), with three optional live tests skipped. Run the existing 240 standalone checks separately and `pnpm typecheck`, `pnpm build`. Then set `IAM_DISCOVERY_E2E_LIVE=1`, configure the localhost Python endpoint and key via environment, and run just `apps/server/src/discovery-http.test.ts`; expected nine passes. A healthy Python service is required. Never run this live check against production. The fixture's selected native row may not exist after a source refresh: treat an unexpected no_data or missing year as a result to investigate, not an excuse to loosen tests.

## Remaining limits / manual check

The active pilot grammar and context restrictions from 4E are unchanged. A real user/native upstream/classifier/UI evaluation must still demonstrate that a native result with no assumed dimensions and an all-years selection can be created, followed by the exact all-source-units discovery command. If the context is ineligible, the native path is expected and should be recorded as such. Review actual browser behavior in Phase 4F or before staging; server-side render does not prove browser interactions. Phase 4G should report eligible coverage, answer accuracy using an independent labelled reference, fallback rates, and paired latency, not compare unrelated datasets or only the successes. No claim of general hybrid superiority.
