# Phase 4G.6e.5e.2a — Concurrent ownership gate

Baseline: `c3a7ef057b86a558d9b34d102a7fd070ac112354`.
The preceding sequential isolation runner passed mock and live on that commit. It did not cover in-flight access or the capacity gate.

Resolve conversation ownership before `busy.has(id)` and the global eight-turn capacity check for valid POST turn requests. Foreign and missing conversations return the same 404 regardless of busy state. Owners still receive 409 for overlapping turns and 429 for new turns at capacity. No changes to session semantics, persistence, discovery, or the concurrency limit.

The extended controlled HTTP-handler test holds one Discovery capability call while checking owner/foreign/missing requests and exact histories. The new capacity test holds eight controlled native result calls with Hybrid disabled (the active Discovery router has a separate two-call limit) and checks foreign/missing 404, owner 409/429, unchanged histories while held, completion of all eight original requests, and no additional native/classifier calls from rejected requests. The single in-flight test retains Hybrid coverage. These use the actual `createApp` and SQLite test setup with mocked Discovery transport and native dependencies; no live provider calls. The initial capacity test failed to reach eight held Discovery calls; the revised test isolates the HTTP gate without changing production limits. They do not prove multi-process locking or authenticated user identity. The in-memory busy set is still per process.

Validation: run `IAM_DISCOVERY_E2E_LIVE=0 pnpm exec vitest run apps/server/src/discovery-http.test.ts`, full offline suite, typecheck, and build. Retain the prior sequential isolation evidence; do not score this as a scientific benchmark.
