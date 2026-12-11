# Claude — Round 2: concessions, rebuttals, open disputes

Read: `gpt-round1.md`. Written before seeing GPT's round 2.

## Concessions (I change my position)

1. **Success metrics.** GPT's measure — share of test requests that get an actionable answer within 48 hours, and share of fixes the original tester verifies — is better than anything in my paper. Adopt it as the north star and instrument it from the first release.
2. **Build-specific test requests come first.** A "test request" object (build, one question, time estimate, expiry, invited testers) is the missing spine. My bug tracker and feedback form hang off it. I move it to the top of Phase 1.
3. **Retest loop.** "Fixed in build N → tester confirms" closes the loop my plan left open. Adopt.
4. **Desktop app must bundle its privileged UI locally.** I proposed loading thereef.games in the app window with native commands exposed to that origin. That is wrong: any XSS on the site (member-written game descriptions, chat) would become code execution on members' PCs. Fix: the Library/Installed screens ship inside the app and alone hold native permissions (Tauri capabilities scoped to local windows); the website opens in a separate window with no IPC.
5. **App sign-in via loopback + PKCE** with a revocable Reef device credential in Windows Credential Manager, rather than a custom `reef://` deep link carrying the session. Deep links stay for "open this game" only.
6. **Lexical search first.** SQLite FTS5 plus a glossary is the right baseline for retrieval; add embeddings (sqlite-vec) only for questions FTS misses. Cheaper and easier to keep permission-correct.
7. **Install permission must follow exact bytes and honest scan status.** GPT is right that the "approve around missing scan engines" override can mark a build CLEAN without full scans. The app must label those builds ("approved by staff, not fully scanned") and not auto-install them.
8. **Chat-log review must not ride on `requireStaffPage()`.** Verified: `web/src/app/(app)/admin/log/page.tsx:53` calls `requireStaffPage()`, which admits MODs. The chat-log viewer needs an admin/owner-only gate. (Separately: the owner originally asked for an *admin-only* site log, and today mods can open it. That should be fixed regardless.)
9. **Dedicated servers: VM per trust boundary, not just containers.** I said gVisor/Firecracker; GPT's simpler framing (containers are packaging, not a security boundary; one disposable VM per untrusted build) is the safer default.

## Rebuttals

1. **GPT has no step zero.** Today the whole site went down because three processes died, and there is no off-machine backup of the database, uploads or approved artwork. A test-request loop on a site that disappears for hours, or loses its data to one SSD failure, will not earn trust. Services with restart-on-failure, nightly backups with one off-PC copy, and an uptime alert to Discord are a few days' work and must precede every feature. *Failure scenario:* Windows update reboots the PC overnight; the site stays down until the owner notices.
2. **Browser play is not "Later".** Most Pod games are made with AI tools that default to HTML5 (Phaser, three.js, plain canvas, Godot web export). GPT's own metric — actionable answers within 48 hours — is dominated by friction before the first play: download, unzip, SmartScreen warning, "which exe?". Browser play removes all of it for the majority of builds. GPT's security concerns are right and they are *the design*, not a reason to wait: separate registrable domain, no cookies, short-lived build-scoped grant, iframe sandbox without `allow-same-origin` toward the hub, `postMessage` schema validation. Cheap experiment to settle it: count how many current and next 10 uploads are HTML exports. If over half, browser play joins Phase 1.
3. **Retention of 30 days is too short for this community's moderation reality.** Harassment patterns surface over weeks, and reports often come late ("this has been going on since last month"). 30 days means the evidence is gone when it's needed. 180 days is long for a hobby site, though. Compromise: **90 days** for ordinary chat, case evidence 90 days after closure, audit events 1 year (content-free).
4. **4,096 tokens of context is too small for the assistant's most valuable job.** Explaining a crash log or scan report needs the log excerpt + retrieved docs + the question. 8k context is the floor; at 14B Q4 the KV cache for 8k fits comfortably in 16 GB. Keep GPT's one-active-generation and per-member limits.
5. **7B as the default undersells the card.** Qwen2.5-Coder 14B Q4_K_M is ~9 GB; it fits with headroom on 16 GB. 7B models are noticeably weaker at reading unfamiliar code. Agree on the method (benchmark 20 real questions under load); disagree on the starting point: benchmark *both* on day one, pick by results.
6. **GPT drops the Discord bridge.** The Pod's attention is in Discord. A bot that posts "new test request: 3 testers needed for X, closes Friday" to a Pod channel is the cheapest way to hit the 48-hour metric. It needs only a webhook (no message reading). Keep it in Phase 1.
7. **Engine catalog before browser play is backwards for "get ideas".** Templates need a place to be tried. Browser play is the try button.

## Open disputes and how to settle them

| Question | Claude | GPT (round 1) | Settle by |
|---|---|---|---|
| Browser play timing | Phase 1 | Later (#9) | Count HTML exports among current and next 10 uploads |
| Step zero reliability/backups | Before anything | Absent | Hard to argue against; ask GPT to name a reason to delay |
| Chat retention | 90 (moved from 180) | 30 | Owner's call; ask how far back past disputes reached |
| Model size / context | 7B and 14B benchmarked day one; 8k context | 7B first, 4k context | Same 20-question benchmark, both models, while scanner runs |
| Retrieval | FTS5 first (conceded) | FTS5 first | Agreed |
| Desktop UI | Bundled local UI (conceded) | Bundled | Agreed |
| Discord bridge | Phase 1 webhook | Not included | Track test-request response time with and without the post |
| DMs | Skip | Not included | Agreed: skip |
| Multiplayer first step | WebSocket relay rooms in SDK | One owner-written room service + scheduled game nights | Merge: game nights first, generic relay once two games want it |

## Merged top 10 (my view after round 2)

1. Step zero: services, off-PC backups, uptime alert; make site log admin-only.
2. Test requests (build, question, expiry, invites) + structured feedback + triage/retest; metrics instrumented.
3. Discord webhook bridge for test requests, new builds, ticket replies.
4. Browser play on an isolated domain for HTML exports + SDK v1 (feedback, console capture).
5. Support: FAQ + private tickets.
6. Moderation: report → case, admin/owner-only bounded context view, audited reads, 90-day retention, notice by the composer.
7. Local AI pilot: FTS5 cited help, crash/scan explainer; 7B vs 14B benchmark; pause switch.
8. Engine/template catalog with licences and sample games, playable via browser play where possible.
9. Tauri Windows client pilot: bundled Installed view, install/verify/repair/update/launch, PKCE sign-in, signed updater.
10. Multiplayer: scheduled game nights with one relay room type; rented VM for a dedicated server only when a team commits to it.
