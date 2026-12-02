# Cloudflare discovery — Increment 14 continuation

Use the GitHub repository Actions secrets CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID. CLOUDFLARE_ACCESS_KEY_ID is not used: an S3-compatible R2 access key ID alone cannot authenticate R2 requests, and the account API token is a separate credential.

The discovery workflow is deliberately GET-only, runs only on the approved feature branch, uses no checkout or third-party action, rejects redirects, and never emits raw API responses. Its public report contains status codes, limited matching counts, and checks against previously documented Studio/AI resource names. It does not read episode objects, run inference, or deploy. A 404 is scoped to the supplied account and resource name; a 403 indicates an access problem. Page counts are not an exhaustive inventory.

Initial verification: run the workflow and inspect its job summary before implementing any live API routes. No actual account access has been established by this document. Keep the account API token server-side and never embed it in the assistant browser bundle. For deployment prefer a separate protected environment with explicit approval, even if the supplied token is write-capable.
