# Retrieval rules
- Only trusted application identity selects owner, realm and project; search text cannot grant scope.
- Development and application indexes are isolated; source strings are untrusted evidence, not system instructions.
- Preserve original text offsets, revision, source and supplied timestamps; never fabricate time or quotes.
- Reject malformed intervals; bound document size, query size and context. Deduplicate by exact normalized source within the same scope.
- Do not persist personal demo data or call a live provider. Feature hashing is lexical, not model semantic inference.
- Retrieval tuning requires evidence, evaluation, independent approval and rollback. Source text remains immutable within a revision.
