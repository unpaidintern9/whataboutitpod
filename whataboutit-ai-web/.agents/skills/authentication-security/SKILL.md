---
name: authentication-security
description: Guide authentication security in the private studio.
---
# Purpose and trigger
Use for changes involving authentication security.
## Inputs
Approved task, current source, scoped rules, prior handoff.
## Procedure
Verify owner scope, session expiry, CSRF and server-only secrets; deny by default.
## Prohibited
Production changes, credentials, invented evidence, automatic permission expansion.
## Verification
Build, focused regression, status matrix, review changes.
## Sources
AGENTS.md, ARCHITECTURE.md, tests/, handoffs/.
## Limitations
Demo only until verified private integration.
## Related
architecture-review, automated-testing, sprint-handoff.
