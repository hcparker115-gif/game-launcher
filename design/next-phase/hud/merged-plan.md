# Five HUD layouts — merged plan (GPT proposals + Claude notes)

GPT: design/next-phase/hud/gpt-proposals.md · Claude: design/next-phase/hud/claude-notes.md

## Where we agreed without talking
Four of five ideas matched one-to-one:

| GPT | Claude | Final |
| --- | --- | --- |
| Soundings (top masthead) | Bridge Deck | **1. Soundings** |
| Keel Dock (bottom dock) | Sonar Dock | **3. Keel Dock** |
| Watch Desk (right inbox column) | Chart Table (right context inspector) | **4. Watch Desk**, with an Inbox / This game tab pair |
| Chart Index (full-screen site map) | Periscope (art-forward, minimal chrome) | **5. Chart Index**, art-forward at rest |

The one disagreement: GPT's **Chart Folio** (320 px list/detail) against Claude's **Command Rail** (icon rail + HUD top bar).
Claude argued Folio spends more width than the rail it replaces, and that the Pod needs one low-risk option that evolves today's shell.
Resolution: **2. Command Rail** is kept, and the expanded rail borrows Folio's best part, a "Jump back in" list of real objects (recent games, your projects) that keeps your place.

## Shared kit (every layout)
- GPT's catch: **fullscreen currently hides Report and Reef Cloud** (game-player.tsx fullscreens the frame wrapper only). Every layout puts the session strip inside the fullscreened element.
- Search Reef (Ctrl+K): Games, Projects, Members, Actions; filtered by access.
- One Inbox: fixes to confirm, playtest calls, release outcomes/approvals, @mentions, staff queue.
- Claude's **Continue** chip: last browser game, one click back in.
- Name + site role always visible or one tap away; staff notice keeps its tone and never steals focus from a game.
- Reef Cloud shows the real state: Saved · Saving · Couldn't sync · Test saves.

## Ranking (joint)
1. Soundings — best default; smallest learning curve; gives the covers the rail's width back.
2. Command Rail — cheapest to ship from today's shell; best for people who already know the site.
3. Keel Dock — best on phones and controllers.
4. Watch Desk — best for playtest nights and staff.
5. Chart Index — most artistic; costs an extra step for routine trips.
