# Directory rules
- app: Own presentation and composition; no privileged calls.
- components: Reusable accessible UI only; feature logic stays outside.
- features: Own feature-specific state and tests; communicate via contracts.
- engine: Validate inputs, authorize capabilities, preserve provenance; no source or permission changes by AI.
- server: Server-only authentication and ownership enforcement required before live integration; no secrets in client.
- contracts: Version shared contracts; reject breaking changes without migration.
- brand: Centralize supplied brand tokens; verify public source before changing.
- tests: Deterministic fixtures; regressions for bugs; no invented results.
