# The Reef: merged next-phase plan

Sources: [BRAINSTORM.md](BRAINSTORM.md) (GPT, 20 ideas) and [CLAUDE-BRAINSTORM.md](CLAUDE-BRAINSTORM.md) (Claude, 22 ideas), written independently.

## Where both agents landed on the same idea

| Idea | GPT | Claude | Notes |
| --- | --- | --- | --- |
| Playtest feedback tied to a build | #1 pick | #2 pick | Strongest agreement. Builds on tester keys. |
| Guaranteed exposure for new or small games | #2 pick ("First three players") | "Discovery without the algorithm" | GPT's version is sharper: reserve slots until 3 real testers respond. |
| AI process credits / disclosure | #4 pick | #5 pick | Structured fields, not a tag. GPT adds "does AI run during play?" |
| Player rollback to older clean builds | #5 pick | Idea #18 | We already keep every clean build, so this is cheap. |
| Browser play | "Browser sampler" (L) | #1 pick (M) | Disagree on effort and priority, see below. |
| Versioned reviews / notes | yes | yes | GPT adds disclosing contributor relationships. |
| Cloud saves | "Save checkpoints" (L) | Idea #19 (M) | Both say pilot with one game first. |
| Follow / devlogs / notices | "Follow a change" | Devlogs + Discord webhook | Merge: follow a game or a specific fix. |

## Ideas only one side had (worth keeping)

- **GPT:** Key receipt & remedy (#3 pick), session finder (filter by playtime and input device), accessibility field notes, one-evening collaborator tasks, hosted playtest nights with RSVP, member-curated double features, retiring-game notice.
- **Claude:** GitHub repo sync (pull tagged releases in automatically), Discord bot (`/reef key`, release posts), public scan receipts, signed releases, report-to-quarantine, jam mode, profile "reef" that grows.

## Where we disagree

- **Browser play.** GPT rates it L and lower priority because of isolation and quota work. Claude rates it #1 because most AI-made games are web games and it removes the download step. **Resolution:** do a small version first: scanned static web builds, served from a separate origin in a sandboxed iframe, members only. No saves.
- **GitHub sync** isn't on GPT's list, but the original request asked for GitHub notes. It stays in phase A.

## Proposed order

**Phase A: close the loop (about 2-3 weeks)**
1. Build-linked playtest cards, with creator reply and "ready for retest"
2. Key receipt & remedy (cheap, uses existing key data)
3. AI process credits on the game page and in filters
4. Visual rebrand to the field-guide art direction, if approved

**Phase B: get games played**
5. First three players (Discover slot)
6. Browser play (small version)
7. Discord bot: release posts and `/reef key`
8. GitHub release sync

**Phase C: depth**
9. Player rollback with save-compatibility notes
10. Versioned reviews, follows and devlogs
11. Session finder, accessibility notes, playtest nights, jam mode
