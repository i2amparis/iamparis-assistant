# Phase 4A — conservative discovery routing policy

Baseline: local TypeScript `bbda9ba` (Phase 3), parent `d20e7293abbf8b8a150c70e5473d2a4ad8c172b3`. Python API baseline `882c936fc4d183fd45683662519b99d34ce7d090`. The installer verifies the prior SDK and contract bytes against the Phase 3 package manifest because the Phase 3 commit is local-only.

## Boundary

`decideDiscovery` is a pure policy module; it is **not** wired into `handleTurn` or any route. It returns an eligibility decision, not an actual response. No network, LLM, conversation mutation, new dependency or change to the running application. `routingMode` returns off unless `IAM_HYBRID_DISCOVERY_ENABLED=1` AND `IAM_HYBRID_DISCOVERY_MODE=shadow` or `active`. Unknown mode fails closed. Shadow and delegate are future execution decisions; setting either variable now does not activate routing. No credentials or raw input are logged.

| Intent (bounded English phrases) | Target |
| --- | --- |
| Which models provide/report this? | modelName |
| Which scenarios provide/report this? | scenario |
| Which regions/countries provide/report this? | region |
| Which variables are available for this scope? | variable |
| Which studies/workspaces provide/report this? | workspace_code |
| Which years have data/are available for this? | year |

Case and horizontal spacing are normalized for intent only, never raw filters. The policy rejects compound, negative, numerical, changed-scope or unsupported utterances, pending clarifications and option-token turns. A scope is eligible only when future server-owned evidence establishes explicit raw identifiers and time selection for the intended projection. The evidence discriminator is a TypeScript boundary, **not an authorization or verification mechanism**; the future adapter must derive it from trusted exact catalogue selections, not browser input, ordinary Draft defaults, a classifier guess or display aliases. No previous filter is removed; an existing target filter or constrained years in a year projection yields native. The other dimensions and optional snapshot are preserved. The request is cloned and validated using the Phase 3 SDK. Malformed or incomplete scope stays native; no request is sent. No automatic broadening, numeric parsing, or chart generation. Native here means nondelegated at the pre-request policy stage, not permission to hide a future delegated no_data/error.

## Follow-on work

4B: derive explicit scope from owned conversation state; define scope invalidation and raw identifiers vs display values. If an ordinary draft is not enough, keep native. 4C: map validated options/provenance to Reply without pretending counts are numeric observations. 4D/E: implement shadow/active execution with default off, stable pending-state semantics, error reporting, and no retry/scope widening. 4F/G: actual conversation tests, independent held-out comparison, performance and safety before deployment. All off-scope work remains native. Exact grammar is deliberately limited until tested on representative inputs. Scope construction, classifier accuracy and live hybrid routing are not proved by 4A.

## Verification

47 isolated policy tests and the prior 51 SDK tests passed together on Node 22.16.0 (98/98). Targeted strict TypeScript 5.8.3 compile passed. Full repository typecheck and Vitest suite are local release checks, not run here. No server restart or API audit needed for this isolated additive stage.
