# Increment 11 — Persistent project intelligence

Baseline: local `07762946284461fd68b35b888b2720989a5b3488`; GitHub `1be7d77bbd190975d1c324b7f2109b66fda000e4`. Synthetic only. No backend calls, deployments, authentication or real data. No new runtime skills activated.

| # | Objective | Acceptance | Evidence / remaining |
|---|---|---|---|
| 01 | Unified project context contract | PASS_DEMO | Typed project and evidence model; bounded and scoped; I11 context test |
| 02 | Persistent episode production history | PASS_DEMO | Existing validated synthetic storage snapshot roundtrip; browser fixture |
| 03 | Versioned editing decisions | PASS_DEMO | Draft/approval history, stale revision rejection |
| 04 | Approved content and artifact relationships | PARTIAL | Approved plan metadata linked to separate draft; actual output artifacts, persisted job payloads and content relationships pending |
| 05 | Previous-episode continuity retrieval | PASS_DEMO | Explicit link, reviewed history, no implicit access |
| 06 | Project-specific production profiles | PASS_DEMO | Validated typed snapshot and explicit approvals |
| 07 | Reusable camera and framing preferences | PASS_DEMO | Movement, zoom, headroom; actual Sprint 08 backend framing contract pending |
| 08 | Audio enhancement preferences | PASS_DEMO | Noise reduction and loudness metadata; no real enhancement |
| 09 | Caption and social content preferences | PASS_DEMO | Caption colors, style, size, clip duration, aspect ratio |
| 10 | Approved workflow inheritance | PASS_DEMO | Frozen workflow revision and steps, explicit draft then approval |
| 11 | Project-aware context assembly | PASS_DEMO | Actual local plan carries approved context; injected model planner receives it; no live provider |
| 12 | Cross-episode evidence selection | PASS_DEMO | Current and explicitly linked prior project, exact verified citations, no unrelated scopes |
| 13 | Semantic retrieval provider contract | PASS_DEMO | Async in-memory index with injected fixture vectors, not real semantic model or Vectorize |
| 14 | Embedding model version tracking | PASS_DEMO | Model/version/dimension match required; no durable vector migration |
| 15 | Source lineage and revision consistency | PASS_DEMO | Scoped references, stale context rejection and transitive redaction on deletion; manually copied information remains untraceable |
| 16 | Production-director candidate | PARTIAL | Plan-only pure function and tests; no manifest registration or live model evaluation |
| 17 | Continuity-manager candidate | PARTIAL | Comparison and warnings, used in project UI; no manifest registration |
| 18 | Context-manager candidate | PARTIAL | Citation identity summary, pure function and tests; no manifest registration |
| 19 | Further frontend controller decomposition | PARTIAL | Project UI and controller extracted; other main.ts responsibilities remain |
| 20 | Full regression and GitHub delivery | PASS | 106/106 local tests, loopback and browser fixture passed; 21 changed files verified against GitHub, main unchanged; see GITHUB_RECEIPT.md |

Tests: `npm test` (94 baseline + 12 new = 106), `python tests/private_http.py`, `python tests/browser_increment11.py`. Native browser HTTP is blocked by administrator policy; compiled module browser fixture verified project profile creation, continuity, inheritance, independent approval, chat plan context, approved local artifact reference and mobile nav/overflow. Browser storage is injected; true restart and authenticated persistence not verified. The semantic index uses explicitly injected synthetic vectors. No OpenAPI/framing contract was located or asserted. A previous episode is advisory evidence; only explicitly approved current profile is active. A model cannot grant permissions. Existing assistant defaults remain deterministic. No production media operation performed.

Local desktop/mobile screenshots excluded from source publication; generated evidence available locally. Existing untracked Increment 09 screenshots left untouched.

Final acceptance: 14 synthetic scoped passes, 1 engineering pass, 5 partial. The 20 objectives were addressed, not all completed.
