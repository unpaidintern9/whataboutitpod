# WhatAboutIt AI deployment handoff

Verified December 2, 2026 (Eastern time).

| Item | Result |
| --- | --- |
| Production | [ai.whataboutitpod.com](https://ai.whataboutitpod.com/) |
| Vercel project | [morg5 / whataboutit-ai](https://vercel.com/morg5/whataboutit-ai), `prj_5XCfIL2KNOTjLNd4q0RQvdKyZjK5` |
| Deployment | `dpl_3Hh2zbcJQAHybT2H4JvjuNkDXftu`, READY in `iad1` |
| Deployment URL | [whataboutit-heugoeb3s-morg5.vercel.app](https://whataboutit-heugoeb3s-morg5.vercel.app/) (team deployment protection applies) |
| Deployed GitHub source | [17ee8554556482e27b4fca7967b07e5301121c68](https://github.com/unpaidintern9/whataboutitpod/commit/17ee8554556482e27b4fca7967b07e5301121c68), `deploy/whataboutit-ai` |
| Main baseline | `1195f4daf631c0bdf8f9ec917a8ce2ba3c2af9fd` |
| Open release PR | [whataboutitpod #3](https://github.com/unpaidintern9/whataboutitpod/pull/3) |
| DNS authority | `ns1.vercel-dns.com` and `ns2.vercel-dns.com` |
| Domain and TLS | Vercel showed the AI domain verified, no conflicts, and no DNS change required. HTTPS returned 200 with certificate verification through the execution proxy, and the browser opened the production app over HTTPS. The origin certificate issuer and expiry were unavailable from the execution proxy. |
| DNS records | The existing Vercel-managed wildcard ALIAS `*.whataboutitpod.com → cname.vercel-dns-017.com.` handles resolution. No dedicated `ai` record was present or required. Vercel lists `0eea4e974b485629.vercel-dns-017.com.` as the project-specific CNAME recommendation if an explicit record becomes necessary. No zone records were edited. |
| Main podcast website | [whataboutitpod.com](https://whataboutitpod.com/) returned HTTPS 200 before and after domain assignment. |
| Studio and Cloudflare | No Studio repository, Worker, bucket, recording, manifest, or other Cloudflare resource was accessed for mutation or redeployed. |

## Build and verification

Vercel cloned the deployed commit from the existing GitHub repository. The dedicated project uses the `whataboutit-ai-web` root, Other framework, Node.js 22.x, `npm install`, `npm run build`, and `public` output. The package lock pins the TypeScript build dependency. Vercel reported a successful build and READY on the pinned source. The deployment was created before the custom domain was assigned. Vercel classified it as production, so a separate Preview-environment build remains pending.

`npm test` on the clean baseline and on the deployment source passed 148/148 tests on local Node v24.22.3. The published staging directory contained 64 files. A scan found no Cloudflare account ID or token environment variable names, Cloudflare API endpoint, Worker origin, or Node environment access in those files. The staging script traverses the browser entry module's dependency graph, allows only three existing browser-safe modules under `dist/server/`, and copies five declared assets. The local server and credential-bearing adapters are outside the Vercel output.

The live desktop browser opened the home page, navigated to Projects and back, submitted a fixed synthetic prompt, and returned a response labeled Studio · synthetic. Chromium smoke checks at 1440×900 and the iPhone 13 viewport (390×664 CSS pixels, emulated) loaded the production files through TLS-verified HTTP requests. Both passed all five navigation destinations, synthetic chat, visible bounds, HTTP checks for loaded assets and JavaScript error checks. These captures use emulated iPhone dimensions.

- [Desktop screenshot](desktop.jpg)
- [iPhone-sized screenshot](iphone.jpg)

Public HTTPS smoke checks returned 200 for the home page and `GET /api/live/status` with `{"enabled":false}`. Unauthenticated `POST /api/live/chat` returned 404. Requests for the loopback server, Qwen adapter, and `/.env` returned 404. Responses included CSP, HSTS, and nosniff. No private data or media was used.

## AI, credentials and private access

The public release is a synthetic demo. It has no server function or live inference route and requires no hosted environment variables. Browser-local demo storage is for synthetic data. Real identity, private persistence, original recording access, media jobs, and hosted Qwen and embedding requests remain unavailable. The earlier [live CI run](https://github.com/unpaidintern9/whataboutitpod/actions/runs/46968837046) verified synthetic Qwen and semantic embedding integration outside this hosted release.

For a later authenticated server-only deployment, the existing managed model adapter uses `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`. Add them as sensitive variables under the dedicated Vercel project's Settings → Environment Variables for the authorized environment only after the server-side authentication and authorization boundary is verified. Use a token restricted to the required Workers AI permission and Cloudflare account. The `WAI_LIVE_PREVIEW`, `WAI_LIVE_EMBEDDINGS` and `WAI_SYNTHETIC_INDEX_CACHE` settings belong to the existing loopback test workflow. `CLOUDFLARE_ACCESS_KEY_ID` is unnecessary for the demo.

## Remaining release tasks

1. Authorize the Vercel GitHub App for `unpaidintern9/whataboutitpod` in the `morg5` team, then connect the existing project under Settings → Git. The linked-create request returned HTTP 400 requiring GitHub integration installation. The Git namespace lookup was empty. Access limited to this repository is sufficient. The explicit Git-source build succeeded without a persistent integration.
2. Approve and merge PR #3 into `main`, then set the production branch to `main`. Automatic approval review rejected the merge because it required separate approval for the protected default branch. Create and verify a separate Preview deployment, then verify a main-based release and record its SHA and deployment ID.
3. Add private identity and authorization before enabling model or Studio access. Verify unauthenticated denial, authorized synthetic Qwen response, rate limits and session isolation. Reuse the existing Cloudflare integration. Reconcile the custom Worker contract, establish a read-only Studio source path, and verify synthetic processing and artifact retrieval before allowing real media.

## Rollback

This is the first dedicated AI production release. Until there is a second verified production build, take the app offline by removing only `ai.whataboutitpod.com` from this project or pausing this AI project if all its deployment URLs need to stop serving. Keep the existing DNS wildcard, root site and Studio intact. After a successor is deployed, restore a known-good AI deployment from the project's Deployments view, then recheck the custom domain, disabled inference status and main website. Keep the source commit pinned in deployment records.
