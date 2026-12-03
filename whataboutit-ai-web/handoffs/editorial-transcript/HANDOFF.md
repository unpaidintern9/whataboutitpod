# Editorial and transcript editing increment — 2026-12-03

Baseline 37d1607ee695291586ae90750a1e13a65ec13859; backend version 376929ea-8702-478e-81aa-74068da260ac inspected. Original recordings remain read-only. Branding, intros/outros, fonts, logos, and publishing deferred.

## 18 delivered frontend improvements (verification required)
1. Preserve backend candidate ordering instead of sorting exclusively by requested duration.
2. Search titles, exact excerpts and rationale.
3. Optional duration/chronological sorting.
4. Display returned candidate count, not fabricated results.
5. Show available editorial concerns.
6. Show backend-provided surrounding dialogue.
7. Select 1–5 reels with actual requested count in chat.
8. Improved clip discovery prompt: strong hooks, complete thoughts, honest shortfall, no auto-render.
9. Lazy transcript editor scoped to current episode revision.
10. Verified parent transcript-window selection and bounded pagination.
11. Match page receipt to analysis manifest and require identity-rate clock/source mapping.
12. Search loaded transcript and select continuous passages.
13. Fine-tune exact timestamped interval boundaries; display actual source time/duration and frame padding.
14. Undo/redo/clear selection draft; original media untouched.
15. Prepare exact continuous source window with explicit budget approval and stable idempotency.
16. Render after separate authorization; use committed prepared source window only after original identity/track/time verification, or prepare fresh exact window.
17. Reopen an existing result rather than repeat the same operation in the same view; natural refinement in chat; optional controls.
18. Focused unit tests and desktop/mobile fixture assertions; corrected previously generated clip source timestamps.

## Boundaries
A timestamped interval may be word- or phrase-level. Transcript edit selects a continuous window only, not an arbitrary multi-cut timeline or rewritten speech. No automatic caption rewriting, filler-word removal, durable edit-version lineage, brand asset changes, or owner publishing approval. Those need additional backend work. Do not claim real authenticated production acceptance from fixtures. No paid production was initiated by this development session. Browser history still reference-only. 

Added synthetic browser fixture for separate exact-window source preparation and render submissions; a repeated open must not submit another render. Live acceptance is still required. The preparation receipt is checked for the source revision, exact interval and expected unique camera/microphone set before a new render can be requested.
