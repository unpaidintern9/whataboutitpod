# Live gateway integration — frontend delivery checkpoint

Date: 2026-12-03 UTC (December 2 Eastern). Tested source commit: `c1eb097ea4ec6e1d84ff21d7ff6e8e557f694c88`. Branch: `feature/private-ai-web`. Main unchanged: `1195f4daf631c0bdf8f9ec917a8ce2ba3c2af9fd`.

## Recovered authority and deployment

Gateway: https://whataboutit-ai-gateway.whataboutit-collab.workers.dev
Gateway deployment: `70a8eb4a-9235-415d-9a79-f6806ab9cb93`, version `13945f96-cd77-4d8b-b68f-5f01c297b62a` (100%).
Backend deployment: `9698a352-86a6-4279-a578-c7f156b9e39d`, version `8d1f028b-87b2-47ba-921a-85aaae80e9c4` (100%).
The named v2 integration ZIP was not present in conversation or library results, so its advertised SHA-256 could not be verified. Exact deployed gateway/backend source was independently inspected instead. No credential values or backend source were copied into the repository. Gateway supports the approved origin https://ai.whataboutitpod.com only; ordinary Vercel preview origins cannot authenticate. No runtime Vercel secrets or DNS changes are required.

## Implementation

- Hosted entry point defaults to authenticated gateway UI, no synthetic fallback. Historical demo remains local-only for regression tests. Existing branded CSS and skill/RAG/memory/learning source modules preserved.
- Access code POST /auth/session, GET /auth/me, POST /auth/refresh, POST /auth/logout. HttpOnly cookie where supported, short-lived bearer in memory only, refresh while active, stale response fencing on logout, no credential storage. Invalid/expired/revoked codes share the gateway's combined error. No caller-selected identity.
- Native production conversation requests and follow-ups through /v1/conversations and /turns. Idempotency, bounded polling (not SSE), local stop/reopen, status/error handling, capability discovery. Backend conversation IDs can be reopened; gateway has no enumeration endpoint. Session-only list, not a durable device catalog.
- Exact backend plan hash and estimated cost are shown; explicit approval <= $0.25, execution uses only returned approval ID. Real execution polling, cancel/resume, child job/episode retrieval. No fresh highlight selection advertised. Model planning and processing are disabled when admission is closed.
- Multiple native File inputs, bounded incremental SHA-256, 8 MiB parts, exact per-part signed delegation to backend, server-confirmed receipts, reselect identical file and resume by upload ID, complete full-object verification. No entire source file loaded into memory. Processing admitted from verified staging references, with a bounded standard episode estimate and explicit budget approval.
- Authorized job/episode IDs, admitted tracks, transcripts, media receipt URLs, SRT/VTT/other output links, native audio/video elements with exact-path short-lived Range tickets, refresh on expired seek/error. Browser-native open/save link rather than forced download; live download and long-playback acceptance pending.
- Supported approved preferences: pink captions, stable camera, allowed framing profile; ephemeral browser-session inputs to backend. No claim that durable preferences, semantic RAG or learning are live.

## Verification

GitHub Actions run [47003128456](https://github.com/unpaidintern9/whataboutitpod/actions/runs/47003128456), job 143900964003, exact tested source above.
- VERIFIED_LOCAL: build and all 159 Node regression tests passed (0 failed). Includes 11 new gateway/hash tests.
- VERIFIED_LIVE: approved-origin CORS 204, anonymous session 401, anonymous capabilities 401, foreign origin 403, one invalid-code attempt 401. No real session or processing submitted.
- VERIFIED_LOCAL: desktop 1440x960 and mobile 390x844 Chromium fixture; intercepted gateway responses; native Blob upload, digest, delegated PUT, plan approval, audio decoding, refreshed ticket, logout and empty browser credential storage. No claim of real inference, actual backend upload, real artifact download, video playback or physical iPhone/Safari acceptance.
- Screenshots: [fixture artifact 15670497477](https://github.com/unpaidintern9/whataboutitpod/actions/runs/47003128456/artifacts/15670497477). Four PNGs (desktop/mobile assistant and playback).
- First CI failed on frontend syntax from replacement interpolation; corrected. Browser runner initially failed because ubuntu-latest was 26.04; pinned ubuntu-24.04. Browser subsequently exposed unbound native fetch; corrected and reverified.
- Production backend SPRINT_HARD_STOP 2026-12-03T00:15:00Z, read back 00:18:04Z; window closed. No new inference/processing jobs initiated; no controls bypassed.
- Valid engineering access code not supplied. Positive live login, authenticated capabilities, ownership isolation, existing artifact retrieval/range, upload, and real recording-to-result remain unverified.
- Studio direct original bucket binding absent. Gateway permits owned episode/manifest retrieval by ID and verified uploaded source references but does not expose enumeration/import of the 38 Studio entries; no claim of complete original recording discovery.
- Existing Vercel project was not present in either accessible connected team. No verified preview, production promotion, DNS or public website mutation. Public AI website readback still showed previous demo. Main not merged. Release only through actual AI project and approved domain.

## Objectives 11–20 (current increment)
| Objective | Status | Evidence / remaining |
|---|---|---|
| 11 Consume authoritative API | PARTIAL | Deployed source recovered; frontend contract and fixture tests pass; missing v2 ZIP checksum and authenticated contract readback |
| 12 Gateway auth | PARTIAL | Five live boundary checks; browser fixture login/logout; actual valid code, expiry/recovery and isolation pending |
| 13 Original recordings | PARTIAL | Owned episode manifest/admitted uploads; no Studio original enumeration/import path |
| 14 Resumable uploads | VERIFIED_LOCAL | Browser fixture + multipart/hash regressions; real authorized upload not tested |
| 15 Durable jobs | VERIFIED_LOCAL | Fixture approve/execute/poll; real execution, cancel/resume acceptance pending |
| 16 Audio enhancement | PARTIAL | Backend tool and artifact routes connected; fixture audio decoded; no new live enhancement |
| 17 Transcription and speaker analysis | PARTIAL | Backend transcript/owned results routes; actual new processing not tested |
| 18 Video editing | PARTIAL | Backend episode estimate/approval and social artifact receipt support; actual render/video playback not tested |
| 19 Playable artifacts | VERIFIED_LOCAL | Synthetic audio Range/ticket fixture; actual authenticated media and download not tested |
| 20 End-to-end | BLOCKED | Needs engineering code, actual hosting release and authorized processing window |

## Next tasks, in order
1. Supply missing v2 ZIP and separate engineering access through an approved secure channel; compare exact contracts/checksum.
2. Morgan's existing Vercel AI project: deploy tested feature branch at approved origin; verify code, login screen and static assets. Do not merge or redeploy public podcast site.
3. At approved origin, verify valid and invalid login, cookie restoration and bearer fallback, logout and isolation; use existing owned artifacts for actual audio/video Range, seek, ticket renewal and download.
4. Verify an authorized synthetic multipart upload and full integrity receipt. Confirm Studio original import/listing contract separately rather than guessing routes.
5. When backend owner opens an authorized processing window, verify Qwen ordinary conversation, production plan, approval, execution, monitoring, cancellation/recovery, transcription, audio and one video/reel render. Record actual receipts. No fresh highlight generation until backend reports fixed.
6. Add durable conversation/episode listing and preference/RAG persistence only when authoritative backend endpoints exist; no competing services.

Documentation commits after the tested source contain no runtime code and use skip-ci solely to avoid rerunning identical source.
