# Increment 14 — integration boundary and missing live contract

The current frontend is still synthetic. No live AI capability has been enabled. Previous backend handoff identified a Worker on `workers.dev`; the exact current Sprint OpenAPI document and service credentials were not recovered. The connected GitHub search found the two WhatAboutIt repositories, neither providing the separate backend runtime contract in the inspected main trees. The connected Cloudflare account returned HTTP 404 / error 10007 for both named Workers `whataboutit-ai` and `whataboutit-collab`; this is not evidence the Workers were deleted or do not exist in another account. Direct endpoint health retrieval was blocked by DNS. No secrets, live media, R2 objects, or write operations were accessed.

## Required handoff from the backend session

- Exact backend repository/branch or exported OpenAPI JSON (with commit SHA and deployed Worker version).
- Service origin and exact request/response/event schemas for capability discovery, chat, structured tool proposals, embeddings, jobs, cancellation, artifact retrieval. No inferred endpoint routes. Credentials must be provided via approved server secret configuration, not source or chat.
- Confirm supported Qwen structured output and embedding model/dimension/version; identify unsupported operations explicitly. Do not introduce a second inference provider.
- Confirm the processing service can read manifest-selected Studio objects through an approved, scoped service authorization path. Confirm which account and binding own both services. A Studio HEAD receipt does not prove the AI Worker can read an object.
- Confirm the output namespace, artifact checksum and revision contract, idempotency, review and publication requirements. Generated output must not overwrite original Studio assets or the current manifest. Studio writes and actual processing are not authorized by a model plan.
- Supply approved synthetic episode ID(s), a bounded cost allowance and expected results for the first controlled end-to-end smoke run. No real recordings until explicit authorization and access verification.

## Implemented preparation

`server/api/verified-http.ts` implements a server-only, configured-origin HTTPS transport with redirects rejected, time and JSON size bounds, redacted HTTP errors, cancellation and a loopback-only test option. It does not assume a Qwen API path. `server/api/studio-http.ts` implements the source-inspected Studio GET catalog, GET manifest and HEAD asset endpoints; project-to-episode mappings are supplied by trusted server configuration. Catalog responses are filtered before returning; a cross-project request is denied before network I/O. An asset receipt must match bytes and SHA-256, carry `x-content-verified: true`, and retain the same manifest revision after HEAD. Legacy objects without verification receipts fail closed. No original bytes are read by this adapter. The configured origin and key must remain server-only; no browser routing or default live binding is added.

`engine/rag/hybrid.ts` fuses lexical and asynchronous semantic rankings using reciprocal rank fusion, rejecting stale/deleted/out-of-scope citations. Synthetic vectors test the mechanism; actual semantic quality requires the provider. `engine/orchestration/provider-context.ts` assembles a bounded internal envelope using authoritative manifest instructions, approved scoped preferences and verified evidence. Trusted callers must provide current project context; citations must be present in the envelope and still current. This envelope is not asserted to be the backend wire format and cannot execute tools.

## First integration sequence after handoff

1. Reconcile each API operation and response field against the immutable contract; add contract tests, then implement the server adapter. Keep demo mode separate from live mode and fail closed when live discovery is unavailable.
2. Prove Qwen chat and structured planning using synthetic data, with deterministic tool authorization independent of model output. Validate model citations against the exact retrieved evidence.
3. Discover the approved Studio episode and validate manifest-selected originals and proxies. Establish actual processing-side source access, including readback and revision preconditions.
4. Verify semantic embeddings and hybrid retrieval on labeled examples. No model identity mixing or silent lexical fallback masquerading as semantic.
5. Submit one explicitly approved synthetic job, verify progress/cancellation/artifacts and output checksums. Do not write back to Studio until a reviewed contract exists. Record actual receipts and costs.
