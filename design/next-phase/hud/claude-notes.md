# HUD layouts — Claude's independent notes (written before reading GPT's proposals)

## What's wrong with the current shell (web/src/components/shell.tsx)
- The whole shell is capped at `--page-max: 1480px` (line 91), so on a 1440p/4K monitor the rail floats in the middle with dead margins either side.
- The 64px top bar (lines 112-121) only holds a breadcrumb, a "Members only" label and the art pause toggle. Prime space, nothing actionable.
- No global search. Search exists only as the store filter.
- No notifications anywhere. Everything we built in round 3 (fixes to confirm, playtest calls, release approvals, review queue) is only discoverable by visiting Library or a game page.
- Chat (components/chat.tsx) exists but has no entry in the shell.
- Staff items are a fourth group at the bottom of the rail with no counts (pending releases, open art reviews).
- Phone: "Menu" dumps the full rail inline above the page (line 104), pushing content down; no bottom navigation.
- Play page: the full shell stays around the iframe; there's no theatre/fullscreen mode, and Reef Cloud status and Report live below the game.

## Things every layout must have (shared HUD kit)
1. Global search / command palette (Ctrl+K): games, members, projects, actions ("Upload a build", "Redeem key").
2. One inbox ("Tide") with typed items: fix to confirm, playtest call, release approved/sent back, report on your game, chat mention, staff queue.
3. "Continue" chip: last browser-played game, one click back in.
4. Role-aware staff badge with queue count.
5. Play mode: the shell gets out of the way; a small in-game strip keeps Exit, save status (Saved · Syncing · Offline), Report, Fullscreen.

## My five
1. **Command Rail** — 72px icon rail that expands on hover/pin; top bar becomes the HUD: search, Continue chip, inbox, profile. Smallest change from today.
2. **Bridge Deck** — no sidebar; a top "bridge" with section tabs (Discover · Library · Workshop · Staff), full-bleed content, Tide panel slides over from the right. Steam-client feel.
3. **Sonar Dock** — console-style: floating glass header and a bottom dock with the 5 destinations; on phones it becomes the tab bar. Play mode sinks the dock.
4. **Chart Table** — maker workspace: left nav, centre content, right "inspector" column that shows context (scan status, team, reports, playtest call) for the current game/project. Best for teams, heavy for players.
5. **Periscope** — immersive: content is the full screen with art behind it; all chrome collapses to one "periscope" button cluster top-left (nav ring) and a status strip bottom. Most artistic, riskiest for findability.
