# Studio source integration — read-only preparation (Increment 13)

Status: source-inspected, **not connected**. Source of truth is `unpaidintern9/WhatAboutIt` at commit `c9423e744ca668e86e631d00f7afd38eaa160a05`. This is a source-code contract, not evidence of the live bucket, deployed Worker version, episode inventory, or credentials.

## Architecture

The Electron Studio owns recordings, upload, verification and collaboration. The configured Cloudflare Worker `whataboutit-collab` binds R2 bucket `whataboutit-collab-media` as `EPISODE_MEDIA`, and the `EPISODES` Durable Object handles collaboration state, presence and editor locks. The AI web application should consume published manifests through a server-side, authorized read adapter. Do not create a second copy of originals or expose a bucket credential in the browser. The AI processing backend remains a separate integration; whether it can directly access the Studio bucket must be verified before using real recordings.

## Source layout and authority

All object paths below are patterns, not observed production objects. R2 uses flat object keys; slashes act as folder delimiters.

| Object pattern | Purpose |
|---|---|
| `episode-index/<episodeId>.json` | Cloud episode library index |
| `episodes/<episodeId>/manifest.json` | Published current manifest (authoritative asset inventory) |
| `episode-history/<episodeId>/<encodedRevisionId>.json` | Historical manifest revisions |
| `episodes/<episodeId>/_system/versions/<folder>/<relativePath>` | New immutable upload object path proposed by Studio |
| `episodes/<episodeId>/<category>/versions/<folder>/<remainingPath>` | Organized verified backup path; category defaults to Project for root-level files |
| `episodes/<episodeId>/<relativePath>` | Legacy assets or readable current-file aliases; not automatically authoritative |
| `episodes/<episodeId>/current-files.json` | Derived readable catalog with source fingerprint |
| `episodes/<episodeId>/upload-status.json` | Latest non-project-only upload state |
| `episodes/<episodeId>/project-upload-status.json` | Latest project-only upload state |
| `episodes/<episodeId>/upload-logs/<operationId>.json` | Per-operation progress and verification |
| `upload-candidates/<episodeId>/<operationId>.json` | Recovery candidate manifest, not the published pointer |
| `upload-organizations/<episodeId>/<operationId>.json` | Verified backup organization plan |
| `verification/<encodedObjectKey>` | Checksum receipt keyed by canonical object key |
| `_system/last-full-backup/<episodeId>.json` | Full-backup proof |

Logical paths: `Audio/` (audio originals), `Cameras/` (camera recordings), `Program/` (program output), `Session/Proxies/` (review proxies; `Review/` is a readable alias), `Exports/` (exports). Session metadata may include `recording-parts.json`, `recording-session.json`, `proxy-catalog.json` for duration; other metadata, timeline, comments, captions and markers appear as typed manifest assets. Never infer exact files from folder names or upload mode. Existing files can be reused across revisions. Read the manifest and honor its actual `cloudPath`; fall back to `relativePath` only when cloudPath is absent. Encode individual R2 path segments with `encodeURIComponent`; the HTTP asset route instead encodes the whole relative path once. The resolver deliberately rejects cross-episode paths, ambiguous empty/dot segments and legacy manifests lacking required revision, byte count or SHA-256; an explicitly reviewed legacy compatibility path can be added later.

## Read boundary

- `GET /episodes` lists cloud episode summaries.
- `GET /episodes/<id>/manifest` returns the published manifest and ETag.
- `GET /episodes/<id>/current-files` returns derived files, duration when available, backup verification and catalog readiness; never confuse aliases with immutable source keys.
- `GET /episodes/<id>/upload-status` (optional `operationId`) reports status, not proof by itself.
- `GET`/`HEAD /episodes/<id>/assets/<encoded relative cloud path>` serves/checks assets via the collaboration API; confirm response and range semantics at integration.
- Studio authentication uses `x-whataboutit-key` or Bearer access key, with authenticated collaboration routes. Do not assume the Studio authentication alone enforces per-episode tenant permissions; our integration must enforce its own authorized episode scope. No endpoint host or credential is configured here.

Publication: upload selection is `project-only`, `project-and-proxies`, or `full-backup`; selected assets are merged into the current manifest as appropriate. The Studio uses multipart with 64 MiB default threshold, 16 MiB nominal part size (adjusted for size), saved part receipts and bounded SHA-256 verification. A manifest is validated against its assets and stored with revision history and conditional publication. Upload progress of 100% or a manifest with `full-backup` selection is not independent proof that bytes are currently available; verify the actual revision, asset receipts and required coverage before processing. The AI web simulated upload transport is not the Studio uploader.

## Later integration sequence

1. Configure a server-only Studio read adapter and explicit identity/episode mapping; no raw R2 key or arbitrary URL from a model.
2. Fetch episode catalog and selected manifest; resolve typed asset references, preserving episode ID, revision, hash, bytes and actual key. Refuse stale or mismatched references.
3. Prefer review proxies for UI playback; use verified originals for processing only when requested and available. Validate range and checksum through the authorized backend. No bulk download to browser for reasoning.
4. Pass source references to the existing AI processing API (exact Sprint OpenAPI contract pending); verify the processing backend can read the existing Studio R2 objects. Keep generated artifact namespace separate until Studio provides a reviewed write-back contract.
5. Reconcile new revision before approval or reprocessing. Never write manifests, modify Studio originals, publish aliases or trigger uploads merely from chat or RAG. For Studio integration itself later, surface the same assistant via an authorized API and project context rather than duplicating the processing engine in Electron.

## Source evidence (immutable GitHub links)

- [Worker binding/config](https://github.com/unpaidintern9/WhatAboutIt/blob/c9423e744ca668e86e631d00f7afd38eaa160a05/cloudflare/collab/wrangler.jsonc)
- [R2 key encoding](https://github.com/unpaidintern9/WhatAboutIt/blob/c9423e744ca668e86e631d00f7afd38eaa160a05/cloudflare/collab/src/storage-keys.js)
- [Worker routes and manifest publication](https://github.com/unpaidintern9/WhatAboutIt/blob/c9423e744ca668e86e631d00f7afd38eaa160a05/cloudflare/collab/src/index.js)
- [Cloud asset paths](https://github.com/unpaidintern9/WhatAboutIt/blob/c9423e744ca668e86e631d00f7afd38eaa160a05/app/src/shared/cloud-assets.ts)
- [Studio uploader and selection](https://github.com/unpaidintern9/WhatAboutIt/blob/c9423e744ca668e86e631d00f7afd38eaa160a05/app/src/main/collaboration-remote-service.ts)
- [Multipart implementation](https://github.com/unpaidintern9/WhatAboutIt/blob/c9423e744ca668e86e631d00f7afd38eaa160a05/app/src/main/collaboration-asset-upload.ts)
- [Organized files](https://github.com/unpaidintern9/WhatAboutIt/blob/c9423e744ca668e86e631d00f7afd38eaa160a05/cloudflare/collab/src/organized-files.js)
- [Current files](https://github.com/unpaidintern9/WhatAboutIt/blob/c9423e744ca668e86e631d00f7afd38eaa160a05/cloudflare/collab/src/current-files.js)
- [Upload state](https://github.com/unpaidintern9/WhatAboutIt/blob/c9423e744ca668e86e631d00f7afd38eaa160a05/cloudflare/collab/src/upload-status.js)
- [Manifest schema](https://github.com/unpaidintern9/WhatAboutIt/blob/c9423e744ca668e86e631d00f7afd38eaa160a05/app/src/shared/collaboration.ts)
