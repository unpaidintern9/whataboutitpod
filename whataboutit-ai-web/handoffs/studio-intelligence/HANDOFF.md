# Studio and persistent intelligence — next 20 frontend objectives

Tested implementation: `d4672097ba452f42094fc7c4ae1916593fc1de50` on `feature/private-ai-web`, based on `44f2bc2ce72a5d6f9e45768bfc2ff998bac6c804`. Production main unchanged. No infrastructure writes or processing jobs were submitted.

## Backend reconciliation
Deployed gateway version `80f67e8d-f800-499a-8e0a-16156e2a2e7f`; backend version `c8c4f575-c394-4131-9c53-41309041416a` (100% as inspected 2026-12-03 UTC). The latter changed during implementation, adding Studio conversation context and bounded source audio preparation. Exact source inspected through authenticated management API, not an authenticated end-user invocation. Studio and archive buckets are bound, 38 catalog entries authorized in aggregate, one selected source readback-verified. The prior audit observed the owner trial with a $5 estimated aggregate limit, $0.25/job, 120-second source window, one concurrent job, and expiry December 9 at 23:55 UTC. UI retrieves current policy, not hard-coded trial balance.

## Objective ledger
| # | Objective | Status and limitation |
|---|---|---|
| 1 | Studio discovery | VERIFIED_LOCAL: authorized catalog endpoint and browser fixture |
| 2 | Searchable library | VERIFIED_LOCAL: title/date filters, pagination, latest and link resolver; search and latest fixture |
| 3 | Episode thumbnails and metadata | PARTIAL: branded monogram, title/date and availability; actual thumbnail URL not provided by catalog contract |
| 4 | Availability indicators | VERIFIED_LOCAL: presence and full SHA readback distinguished |
| 5 | Original camera and microphone selection | PARTIAL: exact track registration and playback; conversational planner receives episode ID and resolves its own source, not a guaranteed arbitrary track selection |
| 6 | Existing recording playback | VERIFIED_LOCAL: native audio decoding with gateway playback ticket fixture; real Studio recording/video not exercised |
| 7 | Authorized source registration | VERIFIED_LOCAL: exact asset, revision, SHA receipt validation; explicit verification control; actual registration not performed |
| 8 | Episode context in conversation | VERIFIED_LOCAL: selected episode shown and studio_episode_id included in project context; end-user inference remains unverified |
| 9 | Remove unnecessary manual identifiers | VERIFIED_LOCAL: Studio library and session chat/result labels; advanced IDs retained for reopening history since no general backend list contract |
| 10 | Persistent preferences | VERIFIED_LOCAL: real backend contract adapter and UI fixture, no competing store |
| 11 | Approval and editing | VERIFIED_LOCAL: draft creation/approval browser fixture; revision/explicit conflict approval contract tests |
| 12 | Memory history and deletion | VERIFIED_LOCAL: history/restore/delete controls with revision preconditions and adapter tests; full lifecycle live test pending |
| 13 | Conversational feedback | VERIFIED_LOCAL: owned turn/execution feedback, optional separate draft suggestion; browser fixture and adapter tests |
| 14 | Knowledge library | VERIFIED_LOCAL: list/view/index/revise/delete UI and adapter; source list fixture |
| 15 | Semantic search | VERIFIED_LOCAL: query contract with lexical/semantic/hybrid choices and idempotency; mocked result in browser |
| 16 | Retrieved source references | VERIFIED_LOCAL: exact retrieval citations, source revision check and transcript intervals where supplied; model citations remain untrusted until checked |
| 17 | Highlight controls | PARTIAL: starter appears only if backend tool availability permits; fresh long-form production not verified |
| 18 | Operating budget and usage | VERIFIED_LOCAL: current owner grant, estimated spent/reserved/remaining, quota and expiry browser fixture |
| 19 | Availability messages | VERIFIED_LOCAL: closed-window draft retained; Studio and knowledge accessible; current trial limits prevent unsupported full-episode creation UI |
| 20 | Authenticated desktop and mobile acceptance | BLOCKED: fixture desktop and mobile passed, five live public boundary checks passed; valid engineering credential and authorized production origin/deployment still needed |

## Evidence
GitHub Actions [47014111244](https://github.com/unpaidintern9/whataboutitpod/actions/runs/47014111244): SUCCESS, 167/167 regression tests, no failures. Desktop 1440x960 and mobile 390x844 Chromium fixture passed existing chat/upload/approval/playback flows plus Studio search/latest, original registration and audio playback, feedback, preference draft/approval, usage and knowledge search. Browser tests intercepted gateway responses; no production inference or processing occurred. [Screenshots](https://github.com/unpaidintern9/whataboutitpod/actions/runs/47014111244/artifacts/15676196816). Public live preflight: allowed-origin CORS, anonymous session/capability denials, foreign-origin denial and invalid-code denial. No secrets stored.

## Remaining release work
- Deploy tested source to the existing AI Vercel project, not the public website. The connected Vercel teams did not contain Morgan's AI project at prior inspection; no deployment was performed here.
- Validate with separate authorized engineering access at approved origin; actual Studio catalog, selected recording Range playback (audio/video), exact integrity receipt, memory lifecycle, retrieval and feedback. Do not post private content or credentials to public GitHub.
- Backend currently resolves a default microphone during conversational planning. Exact arbitrary track processing and full-episode conversational plan validation need backend support/acceptance; direct episode admission supports verified Studio references but owner trial does not include episode processing. Current explicit inline audio windows <=10 seconds; do not silently substitute a preview for a complete recording.
- Actual catalog thumbnails require an authoritative image or preview-thumbnail contract. Generic branded monograms are not episode imagery.
- Current frontend retains existing gateway approval cap and backend authorization. No production readiness claim.
