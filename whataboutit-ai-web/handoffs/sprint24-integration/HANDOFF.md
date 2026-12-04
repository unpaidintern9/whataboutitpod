# Sprint 24 frontend integration handoff — 2026-12-03

Package baseline: `whataboutit-frontend-sprint24-CUMULATIVE.zip`, SHA256 `ab178129defde17e0045866bf9bb067a3e7ab95f0c17a74e4b84cf4cdb41b882`; 40/40 listed files verified. Backend package source `5a1d9349b7d76e02b31ac09d2e2b40b1ec0b30c5`, Worker `1e597798-c1b6-464a-89b7-2f4df20aff7d`, gateway `24ba24f3-cfea-4837-86dd-3139f367be8b`; unchanged deployed contracts independently checked. Frontend baseline `ba9549816a0822847c1eb6670b7b3ece1c4c6629`. Prior CI regression/build and gateway checks passed (203 tests); browser setup cancelled after apt mirror stalled.

## 20 integration areas
1. Typed conversational producer intent handling.
2. Ordinary chat/brainstorming stays plain dialogue.
3. Natural clarification responses, no artificial technical input requirement.
4. Only exact valid production/revision plan with actions, hash and estimate can expose approval; legacy valid plans continue.
5. Grounded episode evidence details in chat.
6. Exact transcript quotes, original source timestamps and validated bounds.
7. Distinguish transcript statements from independent facts and model interpretations.
8. Setup/payoff evidence rendered separately when valid.
9. Partial/excluded findings visible without inventing missing evidence.
10. Source revision/SHA and bounded retrieval caveats, no claim of exhaustive discovery.
11. Existing edit cards directly inside chat.
12. Validate job identity, exact relative media path, receipt SHA, bytes, MIME, review state; reject external links.
13. Existing authenticated playback, refresh and download tickets (no new render).
14. Explicit existing-edit selection and draft revision prompt, no auto-submit or auto-approval.
15. Restore retained response evidence lazily through owned turn retrieval without auto-play or historical approval.
16. Server-reported memory capacity and partial indexing diagnostics (2,000 shared chunk limit).
17. Server-reported indexed opt-outs and next-turn exclusion option, preserving immutable submitted request on retry.
18. Revision-safe memory settings save and refresh; diagnostics collapsed.
19. Desktop/mobile responsive evidence and video layouts; no new navigation or recurring feedback.
20. Contract/regression and full desktop/mobile browser fixtures; bypass stalled apt mirror using hosted Chrome, or bounded Playwright download fallback.

## Verification boundaries
All fixtures are synthetic and must pass before release. Source-grounded advice is not a production-eligible candidate; no automatic authorization, no new rendering, no new media inference in retrieval fixtures. Historical details are read-only, restored from retained response only. Memory opt-out is historical indexing only, not deletion. No authentication, budget, Cloudflare, branding or Vercel changes. Professional editorial quality, listening and independent lip-sync acceptance remain partial; signed-in production smoke test remains separate. No public website modification. Preserve unrelated main changes, including daily-proverb.json, when merging.
