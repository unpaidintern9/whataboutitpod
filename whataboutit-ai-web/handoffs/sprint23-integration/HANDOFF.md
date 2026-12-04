# Sprint 23 frontend integration — 2026-12-03
Source package: whataboutit-frontend-sprint23-CUMULATIVE.zip, SHA256 12a10f0e0f4c74741e4289c0898ffa9d58ca6e5a73b2fc7a56be748b8f6b83ac; 37/37 internal checksums verified. Backend source eb9a5967ca2b5f2b3ff04ea46744569c44b2a709, Worker 247ddd62-105e-4201-882e-00a0677cb3c6 and gateway 24ba24f3-cfea-4837-86dd-3139f367be8b confirmed 100%. Earlier frontend 67aca89be80437fe97d6456f3a73da7462852cf0 is the baseline. Package is a developer reference, not a runtime dependency.

## Scope of 20 tasks
1–6. Server-side chat list/search/pagination; actual user/assistant messages; revision-bound rename/archive/restore; previous context and child results; server history instead of device chat refs. Project results restored via owned conversation associations and existing Studio manifest (no universal jobs list).
7–8. Optional server history memory settings, retention revision and indexing coverage; actual historical-source links on answers.
9. Remove obsolete $0.25 cap; current owner operating policy controls approval, refreshed immediately before approving exact plan.
10–13. Episode-wide analysis and retained topics/chapters; broader story-level and boundary review actions via existing planner and bounded direct endpoint; recorded rejection reasons.
14. Proposed, planned, approved render steps, newly rendered, reused, failed, cancelled, pending counts; reuse output through read-only authorized playback.
15–17. Effective configuration receipt; conservative contextual pacing via new exact-plan request; actual cut count vs proposed cuts; actual final audio measurements. Never claim owner approval or natural pacing/lip sync from technical receipt.
18. Stitched parent transcript evidence and read-only reuse diagnostic.
19. Bounded adaptive monitoring, Retry-After, occupied slot recovery; preserve exact idempotency. No concurrent job limit changes.
20. New contract unit tests and desktop/mobile synthetic acceptance fixture. Production authenticated acceptance is separate and requires normal owner access.

## Boundaries
No real processing, backend writes, auth code changes, budget changes, brand changes or Vercel deployment by this increment. Do not claim five new accepted reels. Raw metadata is optional. Old chat retention can only expose retained Worker records, not external chat history. Existing device-only non-chat references remain opt-in. User chat archive/restore and optional memory settings invoke only explicit authenticated writes. No silent deletion or feedback prompts. New server project normalization inherits only when project key is omitted.
