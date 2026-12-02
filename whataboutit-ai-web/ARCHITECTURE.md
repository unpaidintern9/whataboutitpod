# Architecture
App → orchestration → skill registry / authorization / memory → typed backend capability boundary. TypeScript DOM frontend chosen because package downloads blocked; React migration deferred. Registry is compiled TS; JSON manifests are generated snapshots, not runtime-loaded. In-memory owner-scoped demo store; no durable production storage. Future live calls must be server-side with real authentication.


## Increment 03: retrieval
`contracts/rag.ts` defines source, chunk, embedding/index and context boundaries. `engine/rag/` owns extraction, deterministic feature-hash embeddings, in-memory retrieval, citations and reviewable ranking proposals. `features/knowledge/episodes.ts` binds transcript saves to the index. `app/main.ts` owns user-facing source management and read-only cited search. A separate engineering-only CLI indexes a fixed allowlist of repository docs; no application knowledge is shared. See `docs/MASTER_IMPLEMENTATION_PLAN.md` for the full architecture and 40-task roadmap. Production authentication, model embeddings, persistence and actual media operations remain deferred.

Increment 04: `server/storage/demo-state.ts` is a synthetic browser storage adapter with validated snapshots and rebuilt indexes; not an authenticated server. `engine/skills/revisions.ts` and `scripts/revision-review.mjs` control provisional application/development revisions. `engine/rag/query.ts`, `skill-context.ts` and `feedback.ts` preserve scope and evidence boundaries. `features/studio/workflows.ts` only executes allowlisted local steps.

## Increment 05 boundaries

`server/private-demo.mjs` is a separate synthetic loopback API with authenticated owner identity and encrypted atomic file snapshots. It is not connected to the browser or production. Revision comparison is serialized within one process; expiry is lazy. `server/extraction/extract.py` is an offline bounded document parser with source locators. `server/storage/lifecycle.ts` removes directly traceable derived evidence. Application revisions replay against known baselines in `engine/skills/revision-store.ts`; reviewer names are not identity proofs. `engine/rag/quality.ts` provides explicit source completeness and fact-conflict indicators; `engine/orchestration/plan.ts` plans availability and handles explicit follow-ups. `features/studio/production.ts` validates segment edits, timeline positions and plan exports. No infrastructure provisioned.

## Conversational planning layer (Increment 06)

`contracts/assistant.ts` defines attachment, plan, job and artifact descriptors. `engine/orchestration/assistant.ts` builds deterministic registry-grounded plans, gates unavailable capabilities, attaches approved relevant preferences and assembles scoped source evidence. `features/assistant/jobs.ts` manages bounded local plan state and revisions; no media execution, upload or durable backend jobs are represented as complete. `engine/skills/feedback-revision.ts` generates review-only content-writer proposals from independent corrections, restores only validated pending proposals and never activates authority from browser storage. The backend adapter remains unchanged.
