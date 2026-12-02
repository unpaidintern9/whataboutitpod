# Increment 09 — inspectable intelligence and local transport

Baseline local `e5a685811adc58ba0e34094aa0a142080cfbc421`, remote `b50d1c3a65e42659f70843093bebad9220f4f21d`; source-only tree `8a23e867d8761488a6355684e5ab263e7571950b` matched exactly. See TASK_PLAN.md. No live model or media calls, deployments, private data or infrastructure changes.

| # | Objective | Acceptance |
|---|---|---|
| 01 | Skill-specific behavioral fixtures | DEMO PASS: 15 skills, 46 contract/response/denial checks, three enabled synthetic paths; 12 denied live skills not quality tested |
| 02 | Versioned skill instruction selection | PARTIAL: approved allowlisted content-writer behavior affects actual synthetic response and rolls back; other skills and authenticated approval deferred |
| 03 | Feedback-to-evaluation automation | PARTIAL: independent structured writing corrections produce a measurable baseline/candidate concision check; other skill outputs not evaluated |
| 04 | Preference effectiveness tracking | PARTIAL: scoped matched/contrary correction counts, missing evidence; no causal attribution or live performance |
| 05 | Memory provenance and review | DEMO PASS: linked evidence counts, revision and review in Settings; browser verified |
| 06 | Retrieval evaluation dataset expansion | DEMO PASS: source-level recall, reciprocal rank, exact quotes, no-match and project denial |
| 07 | Ranking revision audit history | DEMO PASS: bounded session activation/rollback events, defensive copies; not durable approval ledger |
| 08 | Knowledge source revision comparison | DEMO PASS: edit text source, exact revision and changed-line counts, stale citations, no extra old text retained |
| 09 | Knowledge conflict resolution workflow | DEMO PASS: explicit acknowledgement bound to visible revisions, revise source and rerun conflict check; no semantic inference or automatic truth choice |
| 10 | Context assembly optimization | DEMO PASS: diverse source citations prioritized within existing exact-quote character budget |
| 11 | Content-addressed development skill proposals | PASS: proposal builder binds committed baseline, evidence file hash and named passing test |
| 12 | Integrate proposal verification into development tooling | PASS: verification CLI and review/promotion checks; independent authorized Git review still necessary |
| 13 | Automated regression evidence collection | PASS: complete passing TAP and SHA-256; reject incomplete, duplicate or failed outcomes |
| 14 | Development knowledge retrieval benchmarks | PASS: 3/3 committed-doc benchmark cases; two positive retrieval and one no-match case; small fixture |
| 15 | Engineering skill coverage audit | PASS for audit delivery: all 19 skills inspected, four missing explicit purpose/limitation labels; audit intentionally exits 1 and no skill changes silently promoted |
| 16 | Unified simulated transport adapter | DEMO PASS: streaming/discovery and local job facade wired; actual endpoint contracts deferred |
| 17 | Event-driven job progress integration | DEMO PASS: UI subscription and cleanup, review event sees committed artifact; local manual planning stages, not cloud processing |
| 18 | Artifact preview and review consistency | DEMO PASS: current plan artifact guard for approval and export, reject cross-conversation and stale revisions; rendered outputs deferred |
| 19 | Comprehensive accessibility and security checks | PARTIAL: mobile nav/overflow and new owner/scope/artifact/approval regressions; full accessibility and security assessment pending |
| 20 | Full regression and verified GitHub delivery | Local PASS: 87/87, HTTP and compiled desktop/mobile fixtures; GitHub receipt separately verified |

Verification: npm test 87/87 (75 baseline + 12 new), python tests/private_http.py PASS, python tests/browser_increment09.py PASS in compiled-module fixture; native HTTP blocked by administrator. Initial browser attempt deliberately hit duplicate source validation; changed fixture to distinct text preserving matching fact. Audit 46/46 application checks and 3/3 development retrieval cases; four development metadata gaps mean audit exits 1, not overall pass. No physical iPhone or real model evaluations. Screenshots outside Git publication.
