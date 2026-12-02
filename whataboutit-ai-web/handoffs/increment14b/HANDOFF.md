# WhatAboutIt AI — Increment 14B implementation handoff

## Scope and acceptance boundary
Continue the existing conversational assistant, not another media engine. The existing Cloudflare application Worker returned 403 without its own credential; the account token is valid for the management and managed-model API, not proof of custom application authentication. No original recording retrieval, production job submission, deployment, or Studio mutation is authorized by this implementation. User requested feature-branch delivery and subsequent main merge on December 2, 2026.

## Implemented
- Opt-in loopback-only synthetic-input live preview with same-origin/cookie checks, bounded per-session requests, aborts, progress NDJSON and validated final responses. Browser control never obtains Cloudflare credentials or submits its private local project or attachments. Model selects skills; no media tools execute. Only progress events are streamed, not model tokens. Separate in-memory user history, synthetic approved preference and two synthetic source documents.
- Managed BGE embedding transport (candidate `@cf/baai/bge-base-en-v1.5`, 768 dimensions), strict envelope and vector validation; hybrid search, identity/revision-checked local synthetic vector cache. No Vectorize provisioning or production index.
- Read-only account API Studio index and published manifest adapter; explicit server project-to-episode allowlist, reference resolution, metadata-only revision indexing. Does not read original media or transcripts, expose live catalog in the browser, or prove processing access. CI preflight reports aggregate metadata only.
- Seven regression tests; complete local suite `npm test`: 148 passed, 0 failed, 0 skipped (141 preserved). Build passed. Actual loopback HTTP tests use injected fixtures. CI live checks and main merge are separate acceptance steps, not claimed here.

## Original 20 objectives
| # | Objective | Scope achieved before live CI |
|---|---|---|
| 01 | Qwen chat interface | Partial — opt-in local server and UI; real remote end-to-end pending |
| 02 | Live streaming | Partial — progress stream, validated final output, cancellation; no token streaming |
| 03 | Model-driven skill selection | Partial — local gateway uses existing real-model port, execution gated |
| 04 | Intelligent tool calling | Partial — validated plan only, no actual tool invocation |
| 05 | Conversation memory | Partial — synthetic preference/history, real project persistence deferred |
| 06 | Embedding discovery | Partial — candidate and expected dimensions, live schema pending |
| 07 | Live embedding adapter | Partial — implemented; actual inference pending |
| 08 | Persistent vector index | Partial — local synthetic cache only; no cloud index |
| 09 | Hybrid retrieval | Partial — local gateway integration and fixtures; live verification pending |
| 10 | Grounded AI responses | Partial — prior Qwen live test passed; new gateway acceptance pending |
| 11 | Studio media access | Blocked — manifest metadata is not recording access |
| 12 | Live episode discovery | Partial — account metadata adapter, no live UI |
| 13 | Verified manifests | Partial — reference metadata only, actual media checksum not verified |
| 14 | Shared project intelligence | Partial — explicit server mapping, no live data in frontend |
| 15 | Incremental episode indexing | Partial — metadata revisions only, no transcript retrieval |
| 16 | Custom AI Worker contract | Blocked — anonymous 403, verified wire schema and app credential unavailable |
| 17 | Durable processing jobs | Blocked — no authenticated job contract |
| 18 | Generated artifacts | Blocked — no authenticated retrieval or real artifacts |
| 19 | End-to-end production test | Blocked — no authorized processing-source path or job contract |
| 20 | Regression and delivery | Local pass; remote and merge pending |

## Running locally
`npm run build`; `npm test`; `npm start` defaults to synthetic simulation. For an explicitly synthetic-only local test, provide Cloudflare credentials via server environment (never a browser or committed file), set `WAI_LIVE_PREVIEW=1` and optionally `WAI_LIVE_EMBEDDINGS=1` and `WAI_SYNTHETIC_INDEX_CACHE` to an absolute `.local` cache file. Open the loopback address printed by the server. Live preview remains separate from normal project chats; no actual media processing. CI tests must use fixed synthetic inputs, bounded model calls, no raw model responses or private metadata in public logs.

## Continuation
Recover current custom Worker OpenAPI and an authorized application credential (do not use the account management token as an application bearer). Establish a reviewed read-only source access mechanism between Studio and the AI backend, then test on synthetic media; preserve originals and manifests. Connect job submission, status, cancel, artifact verification and UI. Establish private server-side persistent RAG/identity before real user data. No public UI deployment or authentication work performed here.
