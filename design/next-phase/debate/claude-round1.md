# Claude — Round 1 position: what The Reef should become

Written independently of GPT's paper. Hardware checked on the host PC: i9-14900KF, 32 GB RAM, RTX 5070 Ti 16 GB, **Windows 11 Home** (no Hyper-V, no Windows Sandbox).

## 0. The thesis

The Reef should not try to be Steam. Steam's moat is scale (payments, millions of users, anti-cheat, CDN). A Pod of tens-to-hundreds of AI game makers needs the *opposite* of scale: **fast loops between "I made a thing" and "someone played it and told me what broke."** Every feature below is judged by one question: *does it shorten that loop or make it safer?*

Three hard truths shape the whole plan:

1. **Discord already exists.** Members live there. Rebuilding general chat, friends lists and voice is expensive and loses to Discord. The Reef's chat should be *contextual* (about a game, a build, a bug, a ticket) and bridge to Discord for everything else.
2. **Everything runs on one home PC.** The site went fully down today because three processes died. Reliability and backups come before any new feature, and anything that runs *member-supplied code on a server* must not run on this PC.
3. **Browser play beats downloads for testing.** Most AI-made games are HTML5/WebGL/WASM (Phaser, three.js, Godot web export, Unity WebGL). One click to play inside the hub is the single biggest win for "a place to test." The desktop app is for native builds and the Steam feel, and comes second.

## 1. Survey: what each launcher actually contributes

| Product | Feature cluster | Worth for the Pod | Verdict |
|---|---|---|---|
| **itch.io** | Browser-playable uploads, devlogs, game jams, "pay what you want", butler CLI for delta patch uploads | Highest. Closest to our audience: indie, experimental, small | Copy: browser play, devlogs, jams, CLI uploads |
| **itch app** | Install/update/launch itch games, sandbox option on Linux | Medium. Proves a small launcher is doable | Copy the install/update model, not the UI |
| **Steam** | Library, auto-updates, beta branches, Workshop, reviews, wishlists, Cloud saves, achievements, overlay, Remote Play, Next Fest demos, patch notes | Mixed. Branches, patch notes, playtest sign-ups (Steam Playtest) are gold; overlay/anti-cheat/Remote Play are not | Copy: branches, patch notes, playtest, reviews-as-feedback. Later: cloud saves, achievements. Skip: overlay, Remote Play |
| **Game Jolt** | Community feed, devlogs, trophies, game API (scores, trophies, data store) | High. Its **game API** is exactly what a hub SDK should be | Copy the SDK idea |
| **Roblox Creator Hub / Studio** | Templates, remixing, analytics for creators, hosted multiplayer servers | High for ideas: creator analytics and templates. Hosted servers are their moat (huge infra) | Copy: templates, creator analytics. Multiplayer only as light rooms |
| **Discord Activities** | Games embedded in voice channels via the Embedded App SDK | High fit: the Pod is on Discord already | Later: let Reef browser games launch as a Discord Activity |
| **Newgrounds** | Ratings, portal judging, community curation | Medium | Copy lightweight curation ("Pod picks") |
| **Epic / EA / Ubisoft / Battle.net / Xbox app** | Storefront, entitlements, friends, cloud saves, social | Low. Corporate store mechanics | Skip, except the clean library UI patterns |
| **GOG Galaxy / Playnite / Heroic** | Aggregate libraries from many launchers, offline installers, DRM-free | Low for us; Playnite's plugin model is interesting | Skip aggregation. Note: keep builds DRM-free and offline-installable |
| **Overwolf** | In-game overlays and apps | Low and risky (anti-cheat flags, injection) | Skip |
| **Rec Room / VRChat** | UGC worlds, social spaces | Inspiration only | Skip |

## 2. Ranked feature list

Effort: S < 1 week, M 1–3 weeks, L 1–2 months, XL more. Risk: what can go wrong.

### Foundation (before anything else)
| Feature | Value | Effort | Risk | Verdict |
|---|---|---|---|---|
| Run site, tunnel, scanner as Windows services with auto-restart | Site stops dying | S | Needs admin once | **MVP now** |
| Nightly SQLite + storage backup, one copy off the PC (e.g. Backblaze B2 or a USB drive + a cloud copy) | One dead SSD = Pod loses everything today | S | Low | **MVP now** |
| Uptime monitor + Discord alert (Uptime Kuma, or a Cloudflare health check) | Know when it's down | S | Low | **MVP now** |
| Real-time transport (Server-Sent Events first, WebSocket where needed) | Chat, presence, live build status | M | Tunnel supports WebSockets | MVP |

### Hub & discovery
| Feature | Value | Effort | Verdict |
|---|---|---|---|
| **Browser play** in a sandboxed iframe on a *separate registrable domain* (e.g. `reefplay.net`, not a subdomain, so game JS can never touch thereef.games cookies) | Biggest single win for testing | M | **MVP** |
| Devlogs + patch notes per game (Steam/itch) | Gives people a reason to come back | S | MVP |
| Ideas board: "looking for playtesters", "prompt that made this", mechanic tags, remix-able templates | Directly serves "get ideas" | M | MVP |
| Game jams (theme, deadline, submissions, voting) | Proven community engine on itch | M | Phase 2 |
| Follow/wishlist + Discord notifications on new builds | Retention | S | Phase 2 |
| Curated shelves ("Pod picks", "needs testers") | Discovery for a small catalogue | S | Phase 2 |
| Reviews/ratings | At this size, structured playtest feedback beats star ratings | S | Skip stars; use feedback (below) |

### Playtesting & feedback
| Feature | Value | Effort | Verdict |
|---|---|---|---|
| **Reef SDK** (`reef.js` for browser games, tiny DLL/HTTP for native): report bug, send feedback, attach screenshot, capture console errors, playtime, FPS samples | Turns every play into data | M | **MVP** |
| Structured feedback form per build (fun / confusing / broken + timestamp in the session) | Actionable, not "cool game" | S | MVP |
| Build branches: `stable`, `beta`, `playtest` with sign-up (Steam Playtest) | Test without breaking players | M | MVP |
| Creator analytics: sessions, median playtime, where players quit, crash rate per build (Roblox-style) | Shows what to fix | M | Phase 2 |

### Debugging
| Feature | Value | Effort | Verdict |
|---|---|---|---|
| Bug tracker per game, fed by SDK reports (status, assignee from the project team, dedupe by error signature) | Core of "debugging features" | M | **MVP** |
| Console/error capture from browser play (via `postMessage` from the sandbox) | Free stack traces | S | MVP |
| Crash reports for native builds (SDK posts a log + optional minidump; Windows Error Reporting LocalDumps for unhandled crashes in the desktop app) | Native crashes are invisible today | L | Phase 2 |
| Upload validator: manifest check (entry file exists, engine detected, size, missing DLLs), explain scan results in plain words | Fewer broken uploads | S | MVP |
| Build diff (files added/removed/changed between versions) | Helps find what broke | S | Phase 2 |

### Engines & tools hosting ("AI-inspired game engines")
| Feature | Value | Effort | Verdict |
|---|---|---|---|
| "Tools" as a content type next to games: engines, frameworks, asset generators, prompt packs; versions, docs page, scanned downloads | Same pipeline as games, small change | S–M | MVP (reuse game model with a `type`) |
| Starter templates: one-click "remix" that copies a template into a new project | Lowers the bar to start | M | Phase 2 |
| Browser-runnable engines/editors in the same sandbox as browser play | Try an engine without installing | S once browser play exists | Phase 2 |

### Multiplayer & server hosting
| Stage | What | Where | Verdict |
|---|---|---|---|
| A | **Lobbies + rooms over WebSocket relay** in the SDK (create/join room, broadcast state, room size cap). *No member code runs on the server*: our relay only forwards messages | Home PC via tunnel is fine (WebSockets pass through Cloudflare Tunnel) | Phase 2 |
| B | **WebRTC peer-to-peer** with our server only doing signalling; TURN relay for strict NATs (coturn on a small VPS, or a hosted TURN service) | Signalling on PC, TURN on VPS | Phase 3 |
| C | **Dedicated servers from member code** (headless Godot/Unity/Node servers) in locked-down containers (gVisor or Firecracker microVMs), CPU/RAM/time quotas, egress firewall, auto-shutdown when empty | **Never on the home PC.** A rented VPS/dedicated box (Hetzner/OVH class) or a game-server provider | Phase 4, only if demand is proven |

Why not C on the home PC: Cloudflare Tunnel doesn't carry raw UDP to arbitrary ports (that's Spectrum, a paid enterprise product), most game servers want UDP, home upload bandwidth is small, and a container escape on the owner's personal PC is the worst possible outcome. Windows 11 Home also lacks Hyper-V, so isolation options are weaker (Docker Desktop would run through WSL2).

### Chat & community
| Feature | Value | Effort | Verdict |
|---|---|---|---|
| Contextual threads: per game, per build, per bug, per ticket, per project (exists in basic form) made real-time with mentions, reactions, attachments (images go through the artwork pipeline) | Keeps discussion next to the thing | M | MVP |
| **Discord bridge**: a Reef bot posts new builds/devlogs/jam updates into Pod channels; optional mirror of a game's thread to a Discord thread | Meets people where they are | M | MVP |
| Presence: "playing X on the Reef" | Social proof | S | Phase 2 |
| DMs between members | High moderation and privacy cost; Discord already does it | — | **Skip** (or later, project-only) |
| Voice | Discord does it | — | Skip |

### Support
| Feature | Value | Effort | Verdict |
|---|---|---|---|
| Ticket system: categories (site bug, report a game, appeal a suspension, key/access issue, scan dispute), status, staff assignee, private staff notes, canned replies | Gives staff a queue instead of DMs | M | **MVP** |
| Help centre/FAQ (markdown pages, staff-editable) | Deflects repeat questions; also the AI's knowledge base | S | MVP |
| Status page (uptime, scanner queue length) | Stops "is it down?" pings | S | Phase 2 |

### Moderation incl. admin-only chat log review
See section 5.

### AI assistant
See section 3.

### Desktop app
See section 4.

## 3. Local AI assistant ("Reef Guide") — feasible? Yes, with limits

**Verdict: very feasible on this PC for a small Pod**, as long as it's queued and the owner accepts that gaming on the same machine competes for the GPU.

**Stack**
- Runtime: **Ollama** (simplest: model management, OpenAI-compatible API, runs on Windows with CUDA) or **llama.cpp `llama-server`** (more control). Bound to `127.0.0.1` only; the site calls it server-side. Never exposed through the tunnel.
- Chat model, pick one (all have Q4 quantizations around 8–10 GB, leaving room for the rest of the machine):
  - **Qwen2.5-Coder 14B** — best fit for "help me debug my game code."
  - **Qwen3 14B** or **Gemma 3 12B** — better general chat / ideas.
  - A 24B model (e.g. Mistral Small) at Q4 is ~14 GB: possible but leaves nearly no VRAM headroom. Not recommended as the default.
- Embeddings for search: **nomic-embed-text** or **bge-m3** via the same runtime; vectors stored in SQLite with the **sqlite-vec** extension (no new database server).
- Expected speed on a 5070 Ti with a 14B Q4 model: tens of tokens per second for one user, which feels like typing speed. Two to four concurrent chats slow everyone down proportionally.

**What it does (in order of value)**
1. Explain *this* scan report / *this* crash log / *this* console error, with the member's own build context.
2. Answer "how do I…" from the Reef help centre, SDK docs and engine docs (retrieval over our own docs, cited).
3. Idea partner: mechanics, names, level ideas, "games like this on the Reef" (retrieval over public game pages).
4. Staff helper: draft ticket replies, summarise a long thread, suggest tags. **Drafts only; a human sends.**

**Guardrails**
- Only signed-in, non-suspended Pod members; per-member quota (e.g. 50 messages/day) and a global queue of 1–2 concurrent generations.
- **Read-only tools.** It can search games/docs and read the asking member's own logs. It cannot post, approve, delete, change roles or touch keys. This makes prompt injection (a game description that says "ignore your instructions…") mostly harmless: the worst case is a wrong answer.
- Retrieval respects permissions: it only sees what the asking member could see.
- Conversations stored for 30 days, visible to the member; staff see them only via the audited review flow.
- **Gaming switch:** an admin toggle (or auto-detect GPU load) that pauses the assistant with a friendly "the Guide is asleep" message, so the owner can game.
- Not for moderation decisions (no auto-bans from an LLM).

**Fallback:** if the PC is off or busy, optionally route to a cloud model (e.g. Claude via API) with a monthly spend cap and a visible "cloud" badge, owner opt-in only. Default off for privacy.

## 4. Desktop app: Tauri 2, website-first

| Option | Pros | Cons | Verdict |
|---|---|---|---|
| **Tauri 2** | ~10 MB installer, Rust backend for downloads/hash checks/unzip/launch, official plugins: updater (signed updates), deep-link (`reef://`), single-instance, shell/process, notifications, autostart. Uses WebView2 (already on Windows 11) | Rust for native parts; WebView2 differences are small on Windows-only | **Pick this** |
| Electron | Most examples (Discord, Steam-like apps), bundled Chromium | 100+ MB, higher RAM, more attack surface | Fallback if Tauri blocks something |
| PWA | Free: installable, own window, notifications | Can't install or launch native .exe builds | Ship as step zero (almost free) |
| .NET (WPF/WinUI) | Native | Rebuild the whole UI | No |

**Shape:** the app window shows thereef.games itself (one UI to maintain), plus native commands exposed only to our origin:
- Library on disk: install, verify SHA-256 against the server, update (download only changed files later), uninstall, "open folder".
- Launch native builds, track playtime, catch crashes and offer "send crash report" (feeds the bug tracker).
- **Only CLEAN, approved builds can be installed**, the app re-checks the hash before every launch.
- Sign-in: Discord OAuth in the system browser, returning via `reef://` deep link (avoids embedded-webview login problems).
- Auto-update of the app itself with Tauri's signed updater.
- Tray icon with notifications (new build of a followed game, ticket reply, mention).

**What it can't fix:** Windows SmartScreen will warn on an unsigned installer. Options: **Azure Trusted Signing** (cheap monthly, but has identity/eligibility requirements to check), or a standard code-signing certificate (more expensive). Until then, members click "More info → Run anyway" once.

**What I'd skip:** an in-game overlay (DLL injection, anti-cheat false positives, huge effort).

## 5. Admin-only chat log review: useful and fair

- **Scope:** only chat that happens on the Reef. Discord DMs and Discord channels are out of scope (and not ours to read).
- **Members are told:** a one-line notice in the rules and next to every chat box: "Staff can review chat on the Reef to keep it safe."
- **Report-first:** members can report a message; reports create a moderation case with the surrounding context. Staff work from cases first, not by browsing.
- **Search/browse for Admin and Owner only** (not Mods), with filters (user, game, date, keyword). Each search/view requires a short reason and writes an **audit entry** that the Owner can see ("admin X viewed thread Y because Z").
- **Retention:** 180 days for normal chat, then deleted; messages tied to an open case are kept until the case closes. Deleted-by-user messages stay visible to admins for 30 days (for harassment evidence), then purge.
- **Exports** only by the Owner.
- **Risks:** some Pod members may be minors (Discord allows 13+); keep moderation data minimal and don't share it outside staff. If members are in the EU/UK, a short privacy notice covers it. AI does not auto-judge; it can at most summarise a case for a human.

## 6. Top 10 roadmap

| # | Item | Phase |
|---|---|---|
| 1 | Reliability: services, backups (off-PC copy), uptime alerts | Now (days) |
| 2 | Browser play on an isolated domain + Reef SDK v1 (bug/feedback/console capture) | 1 |
| 3 | Bug tracker + structured playtest feedback + build branches | 1 |
| 4 | Support tickets + help centre | 1 |
| 5 | Real-time contextual chat, reports, audited admin log review, Discord bot bridge | 2 |
| 6 | Local AI "Reef Guide" v1 (scan/crash explainer, docs Q&A, ideas), queued, read-only | 2 |
| 7 | Desktop app v1 (Tauri): library, install/verify/update/launch, crash capture, deep links, auto-update | 3 |
| 8 | Ideas board, devlogs, jams, templates/remix, tools section | 2–3 |
| 9 | Multiplayer rooms via WebSocket relay in the SDK; then WebRTC + TURN | 3–4 |
| 10 | Dedicated server hosting on a separate VPS with sandboxed containers, if demand proves it | 4+ |

## 7. Where I expect GPT to disagree

- **"Ship the desktop app first, it's the Steam feel the owner asked for."** My answer: the app is a shell around features that don't exist yet. Without browser play, a bug tracker and feedback, the app only installs and launches, and an unsigned installer meets SmartScreen. Ship the PWA now (near-free), Tauri after Phase 1.
- **"Build full chat with DMs and channels."** Discord already wins there. DMs multiply the moderation and privacy burden that the owner also asked us to police.
- **"Run game servers on the home PC with Docker."** UDP doesn't pass the tunnel, upload bandwidth is thin, and the blast radius of member code escaping a container is the owner's own computer.
- **"Use a bigger local model."** 24B+ at Q4 fills 16 GB VRAM and leaves no room for anything else, including the owner's games. A 14B model plus good retrieval beats a bigger model with no context.
- **"Move to Postgres/cloud now."** SQLite in WAL mode handles this community fine. Backups matter far more than the engine. Revisit when there's real concurrency trouble or a second server.
