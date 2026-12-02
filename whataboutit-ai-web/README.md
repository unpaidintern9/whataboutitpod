# What About It? Private Studio
Synthetic-only prototype. Node 22 and TypeScript required to rebuild. Run `npm test`, `npm start`, then visit http://127.0.0.1:4173. Run `npm install` and `npm run build` after cloning; compiled `dist` is generated and not committed. `npm start` uses the compiled application. Do not expose publicly or enter real data. Browser fixture: `python tests/browser.py` with Playwright and Chromium.


Master roadmap: [docs/MASTER_IMPLEMENTATION_PLAN.md](docs/MASTER_IMPLEMENTATION_PLAN.md). Current task status: [TASKS.md](TASKS.md). After `npm run build`, run `npm run search:development -- "RAG architecture"` to search committed engineering documentation. Demo data may persist in this browser only; it is unencrypted and unauthenticated. Use synthetic data only. Clear through Settings. `npm test` runs core and RAG tests. `python tests/browser_increment04.py` runs the current compiled browser fixture (Playwright and Chromium). HTTP server checks are separate. `node scripts/revision-review.mjs evaluate <proposal.json>` evaluates an engineering revision against named tests. Independent review is required.

Increment 05: see `handoffs/increment05/HANDOFF.md` for the authenticated synthetic loopback storage service, offline PDF/DOCX adapter, reproduction commands, 20-objective acceptance matrix and known limitations. Install Python PyMuPDF to run the PDF extraction fixture. The browser demo still uses synthetic localStorage; do not use real data.

### Increment 06: conversational plans

Ask to edit an episode, improve audio, or create reels. The local demonstration creates a capability-gated plan, not rendered media. Select/remove local attachment descriptors and review, approve, revise or cancel a plan. See `handoffs/increment06/HANDOFF.md`. Use synthetic data only.

GitHub source delivery lives in `whataboutit-ai-web/` on `feature/private-ai-web`; from the repository root, run `cd whataboutit-ai-web` before building. Historical screenshots are available in the downloadable local bundle and intentionally excluded from source publication.
