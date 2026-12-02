# Increment 08 — retrieval, conversation and job reliability

Baseline: local `1b67d6c7a8ce2e8a8908d25f737d7c9c615b8daf`; GitHub feature branch `62abfe438021257028d8f21662604a4d642ede80`. Source-only baseline tree matches GitHub exactly (`e0a1181e41e7f8ff98197102a9b58a95fc2e5e3e`). The mounted stale TASKS.md copy was preserved outside the repository and the committed ledger used. No Cloudflare calls, real user data, deployment or main-branch changes.

| # | Objective | Acceptance |
|---|---|---|
| 01 | Integrate approved terminology into actual RAG queries | DEMO PASS: chat, planning evidence and knowledge searches use expansion |
| 02 | Persistent terminology management | DEMO PASS: explicit UI entries, deletion, validated owner/schema restore |
| 03 | Apply evaluated ranking revisions to default retrieval | DEMO PASS: evaluated fixture changes actual chat ordering; no independent real reviewer activation |
| 04 | Retrieval ranking rollback controls | DEMO PASS: session rollback restores original ordering; settings control when active |
| 05 | Complete application skill revision selection | PARTIAL: selected revisions wired to chat and planning; authenticated reviewer and real model behavior absent |
| 06 | Skill-specific feedback evaluations | PARTIAL: manifest and permission checks; no model output evaluations |
| 07 | Development skill proposal verification | PARTIAL: content hash and lifecycle verifier tested; legacy proposals lack content-addressed baseline and CLI not wired |
| 08 | Development knowledge quality improvements | PASS: Git commit provenance and committed GitHub receipt indexing |
| 09 | Structured conversation summaries | DEMO PASS: extractive user-only summaries in History |
| 10 | Long-conversation context management | PARTIAL: bounded user-only context; no semantic summarization or long model context |
| 11 | Improved contextual follow-up interpretation | DEMO PASS: explicit follow-up handling, bounded preceding user query |
| 12 | Unified attachment lifecycle | DEMO PASS: local handles and descriptors stay aligned; no upload |
| 13 | Artifact review and revision history | DEMO PASS: previous plan artifacts and approval history retained within session; no rendered media |
| 14 | Simulated backend job event subscriptions | PARTIAL: monotonic local subscription API and progress UI; no network stream or UI subscription transport |
| 15 | Job retry and recovery controls | DEMO PASS: local retry limit, failure/cancel paths and cross-chat denial |
| 16 | Unified capability discovery contract | DEMO PASS: versioned available/unavailable list and Settings readback |
| 17 | Personalization profile management | DEMO PASS: preview approved preferences by selected episode or shared scope |
| 18 | Knowledge conflict review interface | PARTIAL: scoped source titles/revisions for explicit key/value contradictions; semantic conflicts and resolution pending |
| 19 | Comprehensive accessibility improvements | PARTIAL: skip link, focus/control sizing, reduced motion and mobile fixture; no full audit |
| 20 | Full regression and verified GitHub delivery | PASS locally: 75/75 tests, loopback storage, compiled desktop/mobile fixture; remote receipt required separately |

Verification: `npm test` 75/75 (66 baseline + 9 new); `python tests/private_http.py` passed; `python tests/browser_increment08.py` passed compiled fixture, native HTTP blocked by administrator. First browser run timed out because the test selected hidden message text; corrected selector targeted History heading. Source snapshots and media remain synthetic. Actual backend, reviewer identities, authenticated storage and physical-device checks deferred. Screenshots stored outside source publication.
