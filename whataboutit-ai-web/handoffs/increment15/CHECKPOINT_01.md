# Increment 15 — Production integration checkpoint 01

Base: `1195f4daf631c0bdf8f9ec917a8ce2ba3c2af9fd` on main.
Branch: `increment15/production-integration`.
Scope: source-only, disabled by default. No main merge, infrastructure mutation, production deployment, media reads, or model inference performed in this increment. Existing public/demo interface remains unchanged. An automatic hosting preview has not been checked.

## Implementation
- `server/private-chat.mjs`: configured Cloudflare Access RS256 JWT validation using the configured team JWKS; checks issuer, audience, expiration, optional not-before, subject and email allowlist. Strict origin and JSON request checks, bounded prompt/output, timeout and per-instance concurrency, no token or private prompt in browser persistence. No user-supplied routing or tool invocation. Managed Qwen SSE proxy with no simulated fallback. Per-instance concurrency is not a distributed rate/cost limit; add one before enabling.
- `api/private/status.mjs` and `api/private/chat.mjs`: Vercel Web Handler candidates assuming application root is whataboutit-ai-web. Hosting root, build/output settings and protected routing are NOT confirmed.
- `private-chat.html`, `private-chat-client.mjs`: separate opt-in, no local storage, text-only SSE rendering, stop button, no synthetic fallbacks. Existing main app and its synthetic storage are not changed.
- `tests/increment15-private-chat.test.mjs`: seven credential-free fixture tests for authorization, configuration, origin, stream forwarding, provider failure and concurrency. Not executed; the repository is available via GitHub connector but no checkout or branch CI runner was available. Existing workflows intentionally unchanged.
- Model identifier retained from verified Increment 14B; actual streamed protocol and end marker must be verified with the real model before activation.

## Configuration (names only; never commit values)
WAI_PRIVATE_CHAT_ENABLED=0 (default; enable only in an authorized isolated preview after acceptance)
WAI_ACCESS_ISSUER (trusted https://<team>.cloudflareaccess.com)
WAI_ACCESS_AUDIENCE (application AUD)
WAI_ALLOWED_EMAILS (explicit comma-separated approved identities)
WAI_APP_ORIGIN (exact HTTPS preview origin)
CLOUDFLARE_ACCOUNT_ID
CLOUDFLARE_API_TOKEN (least privilege Workers AI inference token, NOT the broad management token)
Cloudflare Access must protect the page and API and forward its signed assertion. The server verifies the signature independently. Direct Vercel preview URL bypass must be tested and denied. Add distributed per-user rate and cost limits, confirm provider privacy and retention, and obtain approval before any real private prompts. All config and authorization provisioning are still outstanding. Do not enable on production before security/live acceptance.

## Twenty-objective acceptance ledger
Status PARTIAL means source candidate exists, no live acceptance. OPEN means no implementation in this checkpoint. BLOCKED means required external evidence/contract missing.

| # | Objective | Status | Required closure |
|---|---|---|---|
| 1 | Production authentication | PARTIAL | Provision Access, verify approved login and direct-origin denial |
| 2 | Server-side variables and secrets | PARTIAL | Set least-privilege scoped secrets in isolated hosting preview; no secret values committed |
| 3 | Live Qwen inference through deployed app | PARTIAL | Route and client candidates; actual authorized inference and browser readback |
| 4 | True token streaming | PARTIAL | SSE forwarding and client parser candidates; real multi-chunk model and cancellation test |
| 5 | Remove synthetic default | OPEN | Preserve demo until private live acceptance, then separately approve switch |
| 6 | Persistent conversation storage | OPEN | Approved durable owner-scoped store, retention/deletion, authenticated sync |
| 7 | Persistent vector storage | OPEN | Reuse existing BGE model and select approved private scoped index |
| 8 | Project preferences and memory | OPEN | Owner-scoped durable preferences and explicit approval |
| 9 | Index authorized Studio transcripts | BLOCKED | Authorized source revision and actual transcript inventory |
| 10 | Grounded responses with citations | OPEN | Connect existing validated retrieval/grounding, no provisional streamed citation claims |
| 11 | Recover exact backend API | BLOCKED | Backend handoff/OpenAPI with version, methods, request/response and auth |
| 12 | Authenticated app-to-Worker | BLOCKED | Backend-specific scoped application credential; never send management token |
| 13 | Authorized original recording access | BLOCKED | Approved immutable source, coverage, checksums, backend read proof |
| 14 | Direct media attachments/uploads | BLOCKED | Authorized upload contract, bounded multipart/resume, ownership |
| 15 | Durable job submission/progress/cancel | BLOCKED | Exact backend job contract, idempotency and recovery semantics |
| 16 | Conversational audio enhancement | BLOCKED | Real audio processing integration |
| 17 | Transcription/speaker identification | BLOCKED | Real transcription/diarization integration |
| 18 | Clip selection/video editing | BLOCKED | Approved source and real timeline/render integration |
| 19 | Playable artifacts/revisions | BLOCKED | Authorized artifact contract, checksums, playback and lineage |
| 20 | Live acceptance/security/deployment | OPEN | Full regression, protected browser E2E, no production change without approval |

## Verification and continuation
Run from application directory with Node 22:
`node --test tests/increment15-private-chat.test.mjs` then `npm test`.
Independently inspect hosting project root and Access config; test disabled and anonymous denial; verify real SSE on an approved synthetic prompt in isolated preview. No fake PASS is assigned. The previous 148 passing regressions apply only to Increment 14B.
Recover the exact backend contract from the media-processing development session before writing route guesses; use the existing Studio storage contract for immutable source verification and never duplicate original recordings. Next priority is protected browser acceptance plus the media engine contract, not more demo skills.
