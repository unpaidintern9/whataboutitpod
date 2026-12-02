# WhatAboutIt AI — master implementation plan

Version 1.2 — December 2, 2026. This document and TASKS.md are the durable plan and execution ledger. Update both by commit; do not discard unfinished work. Single implementation session, no separate workstreams. Verify before commit; only push to an explicitly authorized remote; source-only publication to unpaidintern9/whataboutitpod on a separate feature branch is authorized as of December 2, 2026. Never change the public website or existing backend in this frontend project.

## Mission and boundaries

Private podcast studio: simple branded conversational UI, episode and clip workspace, transcript editing, media previews, approved brand and personal memory, skill orchestration, development intelligence and application intelligence. Use a typed adapter for the future existing Cloudflare backend; no live API, new provider or infrastructure provisioning in this increment. Synthetic data only until authentication, authorization and private persistence are verified. Preserve source media and quotations. No self-modifying skills, unreviewed instruction changes, credentials, or private data in Git.

## Knowledge architecture

RAG retrieves evidence; memory supplies approved preferences; skills define permitted task behavior; learning proposes reversible improvements. The orchestration layer validates scope, assembles bounded evidence and preferences separately from trusted skill instructions, and returns grounded citations or an explicit no-match result. Development knowledge is an isolated collection; app users cannot query it. Store original assets and transcripts in private R2 later, relational metadata and revisions in D1, embeddings in Vectorize (or interchangeable managed AI Search), embedding inference through existing approved backend or Workers AI after verification. Workers enforce authentication and permissions; Queues/Workflows can index asynchronously. Local demonstration uses deterministic lexical retrieval and feature-hash vectors, not semantic model embeddings. Actual semantic quality, authorization and durable storage are production gates.

Collections: episode transcripts (speaker/timestamps when present), brand, creative assets/captions, research, performance, production workflows, approved personal knowledge. Development collection contains decisions, tested fixes and evidence, not personal content. Sources remain data, never instructions. Do not invent timestamps or quotations. On deletion, remove active index entries, invalidate references and enforce revocation on future retrieval; production must implement durable deletion and retention.

## Improvement lifecycle

Development: record verified failure/fix evidence, propose versioned engineering skill revision, run baseline and regression tests, obtain independent approval, promote, preserve rollback. Application: capture authorized feedback, distinguish explicit preferences from inferences, detect conflicts, propose improvements, evaluate and approve before activation. RAG feedback may propose bounded ranking changes; never silently rewrite historical sources or bypass permission filters. Keep evaluation fixtures and actual results, not fabricated scores.

## Master tasks (40)

| ID | Scope | Acceptance gate |
|---|---|---|
| T01 | Modular architecture | Scoped boundaries and dependency checks |
| T02 | Engineering rules | Root and scoped AGENTS.md |
| T03 | Development skills | Reusable, tested instructions and examples |
| T04 | Development intelligence | Evidence, independent review, versioning and rollback |
| T05 | Branded assistant UI | Verified brand assets and responsive workflows |
| T06 | Application skills | Registry, validated orchestration and permissions |
| T07 | Memory | Scoped, approved, editable private preferences |
| T08 | Application intelligence | Feedback, conflict resolution, evaluation and rollback |
| T09 | Episodes | Create, manage and scope projects |
| T10 | History | Create, reopen, delete and persist chats |
| T11 | Clips | Validated plans and media rendering/preview |
| T12 | Transcripts | Editing, timestamp validation, provenance |
| T13 | Caption presets | Validated presets and visual preview |
| T14 | Workflows | Saved versioned sequences and execution |
| T15 | Media previews | Safe local playback and authorized artifact retrieval |
| T16 | Mobile | Responsive accessibility and installation |
| T17 | Unified API adapter | Typed transport-independent request/response |
| T18 | Evaluations | Repeatable capability-specific and browser tests |
| T19 | Authentication/storage | Server-authenticated ownership and durable privacy |
| T20 | Live backend | Verified capabilities, jobs and artifacts (deferred) |
| T21 | Git delivery | Clean commits, authorized remote readback |
| T22 | Security/handoff | Verified evidence, limitations and artifacts |
| T23 | RAG architecture | Scoped rules, modules and contracts |
| T24 | Knowledge library | Add, search, delete sources |
| T25 | Ingestion | Validated inputs and duplicate detection |
| T26 | Extraction | Preserve source provenance; broader formats later |
| T27 | Chunking | Meaningful spans and timestamps |
| T28 | Embedding adapter | Replaceable deterministic and model adapters |
| T29 | Vector index | Insert, retrieve, update and delete |
| T30 | Hybrid retrieval | Keyword and vector search; semantic model later |
| T31 | Ranking | Measurable relevance and deterministic ties |
| T32 | Citations | Traceable exact quotes and source intervals |
| T33 | Context assembly | Bounded evidence, memory and skill identity |
| T34 | Isolation | No unauthorized owner/project/development retrieval |
| T35 | RAG learning | Reviewed/evaluated feedback ranking revisions |
| T36 | Development RAG | Separate engineering knowledge |
| T37 | Episode indexing | Index new/revised transcripts automatically |
| T38 | Lifecycle | Revision, deletion and reindexing |
| T39 | RAG evaluations | Relevance, accuracy, isolation and regression |
| T40 | Production RAG | Live embeddings/index through verified backend (deferred) |

## Increment 03 scope

Twenty actionable IDs: T12, T13, T15, T23–T39 inclusive. They are attempted at demonstrable local scope; partial status remains when acceptance requires unavailable production services, broader file support or independent review. T19, T20 and T40 remain production gates. T21 requires verified remote delivery; source-only public feature-branch delivery is now authorized. Record actual test results in the increment handoff and update TASKS.md; never equate a demo with production readiness.

## Increment 06 direction

Keep the web application conversational; do not build a full manual editing suite or duplicate the existing Cloudflare processing engine. Prioritize intent, scoped context, skill planning, capability gating, attachment selection, job and artifact review, revisions, memory, application and development intelligence, typed API contracts, and verification. The live API remains deferred. See `handoffs/increment06/TASK_LEDGER.md`.

## Intelligence-first sequencing amendment (Increment 10)

The current delivery sequence and revised acceptance criteria are in `docs/INTELLIGENCE_ROADMAP.md`. Preserve all original task IDs and partial states. Defer authentication/deployment to Increment 15; focus on real integration readiness, project context and specialized behavior rather than expanding generic simulated functionality. Candidate skills require distinct validated contracts and evaluations before registration.
