# Test results

> whataboutit-ai-web@0.1.0 test
> npm run build && node --test tests/*.test.mjs


> whataboutit-ai-web@0.1.0 build
> tsc -p tsconfig.json

TAP version 13
# Subtest: registry and malformed definitions
ok 1 - registry and malformed definitions
  ---
  duration_ms: 0.916995
  type: 'test'
  ...
# Subtest: disabled media cannot run even with capability and approval
ok 2 - disabled media cannot run even with capability and approval
  ---
  duration_ms: 0.436334
  type: 'test'
  ...
# Subtest: missing grant fails
ok 3 - missing grant fails
  ---
  duration_ms: 0.108142
  type: 'test'
  ...
# Subtest: complete feedback lifecycle
ok 4 - complete feedback lifecycle
  ---
  duration_ms: 1.318616
  type: 'test'
  ...
# Subtest: owner separation
ok 5 - owner separation
  ---
  duration_ms: 0.271737
  type: 'test'
  ...
# Subtest: attachment names cannot grant permissions or create memory
ok 6 - attachment names cannot grant permissions or create memory
  ---
  duration_ms: 0.111577
  type: 'test'
  ...
# Subtest: bounded input
ok 7 - bounded input
  ---
  duration_ms: 0.157496
  type: 'test'
  ...
1..7
# tests 7
# suites 0
# pass 7
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 72.748321

PASS: desktop/mobile render, navigation, new chat, starter, submission, learning approve/apply/delete/revert, attachment selection, blocked media, empty input, keyboard tab, no desktop JS errors, no mobile horizontal overflow

Browser fixture assembles compiled scripts and substitutes timestamp ID for crypto.randomUUID because about:blank is not secure; HTTP navigation blocked. No real iOS or full accessibility audit.

