# Frontend simplicity pass — December 3, 2026

Baseline: a7db1ea7f425371487eed5812cabb398d0e047fb. Prior CI run 47175363130 passed 178/178 tests and both mock browser fixtures. This pass does not change Cloudflare, access codes, operating budgets or media originals.

## Default UI
- Focused episode detail and back-to-library action; advanced search optional.
- One primary create-reel action; style, advanced discovery and admission details collapsed.
- Three highlights shown initially; reveal remaining candidates; select one before showing preparation and render controls.
- Preparation and rendering retain separate approvals; reopening existing results is read-only.
- Source verification, recording playback, exact microphone controls and manual episode setup remain available in disclosures.
- Single recent-work list, no duplicate history cards; eight recent chats/results initially, expandable.
- Technical capabilities, device history preferences, preference creation and revision history are optional.
- Episode refresh replaces the previous card; cancel/resume shown only for relevant states.

## Next 20 improvements (planned, not claimed implemented)
1. Owner-scoped conversation listing/search and pagination (backend contract).
2. Restore complete user/assistant transcript, plan and attachments across devices (backend contract).
3. Persistent project/result library across devices (backend contract).
4. Reliable named chats with rename/archive controls (backend contract).
5. Continue a recovered conversation with its exact project context (backend contract).
6. Live processing indicator with durable stage names instead of generic job states.
7. One click to open the next proposed plan after prerequisites complete.
8. Restore prepared-source and render associations across navigation/reload from server receipts.
9. Automatically reopen completed media in the relevant chat.
10. Compact video-first reel cards with duration, aspect ratio and actual validation status.
11. Compare two candidate excerpts side by side.
12. Timestamped transcript search and click-to-seek within verified media.
13. Edit preferences through plain-language choices; preserve explicit approval.
14. Single readable plan summary showing cost, source interval and expected output.
15. Present read-only budget/availability only when relevant; no quota dashboard by default.
16. Persistent review/approval status from actual feedback receipts; no invented approval.
17. Safe retry/recovery with clear actions for transient errors and changed plans.
18. Mobile touch and keyboard accessibility audit, including reduced motion and focus restoration.
19. Lightweight loading states, request cancellation, pagination and cache invalidation.
20. Authenticated end-to-end browser acceptance with a bounded, separately approved real production.

## Backend dependencies
The deployed gateway at audit time exposes individual conversation reads but no owner-scoped conversation enumeration, complete user message history, or general production list. Do not pretend device-only references are cross-device history. Preserve existing original media and separate all paid operations from read-only recovery.
