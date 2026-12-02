# Increment 07 — conversational intelligence and API readiness

Scope: synthetic application only. No Cloudflare calls, public website main changes, live media processing, credentials or real data. The 20 objectives below use the exact Increment 07 queue; a scoped pass is not a production pass.

| # | Objective | Acceptance |
|---|---|---|
| 01 | Streaming response UI | DEMO PASS: chunked simulated replies; stop and terminal validation |
| 02 | Message editing and regeneration | DEMO PASS: new branches, original retained, no duplicate regenerated prompt; edited branch requires follow-up |
| 03 | Conversation branching and context | DEMO PASS: prefix, project and original preserved |
| 04 | Contextual follow-up suggestions | DEMO PASS: deterministic source/content suggestions |
| 05 | Unified artifact preview and review | PARTIAL: production plan JSON download; live artifacts not connected |
| 06 | Automatic memory relevance | DEMO PASS: category, scope, approval, confidence, bounded selection |
| 07 | Preference application across compatible skills | PARTIAL: all 15 skill mappings; only synthetic writing and planning applied |
| 08 | Structured feedback patterns | DEMO PASS: batch discovery, deduplication, contradiction and approval gate |
| 09 | Versioned skill activation and rollback | PARTIAL: existing validated revision registry; authenticated runtime activation still pending |
| 10 | Personalization profiles | DEMO PASS: derived approved preferences per skill in Settings |
| 11 | Context-window budget | DEMO PASS: bounded serialized evidence, exact quotes, no token-model claim |
| 12 | Query expansion | PARTIAL: validated explicit alias function and retrieval fixture; no persisted approved alias UI |
| 13 | Ranking evaluation and promotion | PARTIAL: evaluated session controller and rollback; not wired into default retrieval |
| 14 | Knowledge freshness and contradictions | PARTIAL: current revision check and explicit fact conflicts; no external freshness or semantic contradiction inference |
| 15 | Citation integrity and deletion | DEMO PASS: verified citation scope and repeated-feedback lineage deletion; unlinked copies remain outside scope |
| 16 | Development skill lifecycle | PARTIAL: existing proposal/evaluation/review controls preserved; nested Git knowledge indexing fixed; no independent promotion |
| 17 | Architecture and dependency boundaries | PASS: static engine/contract import regression; existing server dependency removed |
| 18 | Simulated streaming and job contracts | PARTIAL: streaming wired, monotonic job event validator tested; real job transport and UI event subscription pending |
| 19 | Failure, timeout, retry, cancellation | DEMO PASS: bounded retries before output only; stale output rejected; timeout and stop tests |
| 20 | Regression and GitHub delivery | PASS: local verification and remote tree readback; see GITHUB_RECEIPT.md |

Verification: 66/66 automated tests, including 11 new. Real loopback HTTP storage checks passed. Compiled module browser fixtures passed: Increment 06 plan workflow and Increment 07 streaming, cancel, regeneration, edit branch, mobile navigation and overflow. Native HTTP Chromium navigation still blocked by administrator. No physical device or actual backend verified.
