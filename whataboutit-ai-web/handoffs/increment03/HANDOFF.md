# Increment 03 — RAG and studio foundations

## Scope and evidence
Baseline fbb37e6873f3aee5053f1f91052f3a97dd60f8de. 20 selected task IDs: T12, T13, T15, T23–T39. Fifteen passed at scoped architecture/demo level (T23 PASS; T12,T13,T15,T24,T25,T27,T28,T29,T31,T32,T34,T36,T37,T38 PASS_DEMO). Five remain partial (T26,T30,T33,T35,T39). No production task completed. See TASKS.md for every acceptance/remaining requirement and docs/MASTER_IMPLEMENTATION_PLAN.md for the durable 40-task plan.

## Verified
- TypeScript build, 24/24 automated tests (13 existing + 11 new), actual test output TEST_RESULTS.txt.
- Desktop and mobile inline browser fixtures passed; knowledge add/search/delete, episode timestamps, chat source references, stale historical answer suppression, visual caption preview, synthetic WAV and WebM decode, old workflow regressions. Captures in this folder.
- HTTP server and CSP headers separately reachable; actual Chromium HTTP navigation (including route relay) failed with administrator policy, so compiled modules were combined in an inline fixture. No claim of full deployed browser verification.
- Development CLI returned actual repository source excerpts (DEVELOPMENT_SEARCH.json).
- No live API, provider model or cloud resources changed. No real personal data included.

## Remaining limitations
The feature-hash index is lexical, not true semantic search. Scope filtering is synthetic, not server authentication. All user data is session-only; index removal suppresses historical retrieved text in the UI but does not securely erase stored chat text. Transcript intervals apply to source segments, not precise word timing. Text/Markdown only; arbitrary format extraction not implemented. RAG only runs on explicit search intents and is extractive, not model generation. Ranking approval/rollback is a tested foundation, not connected to real user feedback or independently approved. Need broader relevance datasets and production tests. Media preview is local only, no real processing. No public repository push: previous private-target blocker remains, no remote configured. Existing public website and backend untouched.

## Next
1. Complete T03/T04 and T08 with executable development/app revision review workflows and actual evidence-backed evaluation.
2. Expand retrieval intents, approved preference routing and source lifecycle; add supported parser adapters.
3. Build durable demo persistence only with synthetic data; production auth and private storage are separate gates.
4. Continue episode/clip workflow and media preview integration; add installation and accessibility checks.
5. T20/T40 remain deferred until verified existing backend API is provided. Only push to an authorized private repository.
