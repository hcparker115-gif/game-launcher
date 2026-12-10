# The Reef: next-phase ideas (Claude's list)

Written independently of GPT's list. Effort: S = a day or two, M = about a week, L = multiple weeks.
Tags: **[gap]** = something big launchers are known to get wrong.

## Play & discovery

1. **Play in browser** (M) [gap]
   Upload a web build (HTML/JS/WASM). The Reef serves it in a sandboxed iframe on its own origin, with a strict CSP and no access to cookies. Clicking "Play" is far less friction than downloading a zip. Steam has nothing like this, and itch.io's version is fine but inconsistent. Most AI-made games are web games anyway.
2. **Discovery without the algorithm** (S) [gap]
   Small games get buried on Steam and itch. Instead: a "Fresh from the Reef" rotation that guarantees every new game front-page time, plus a weekly "Staff/Elder picks" shelf curated by people. No paid placement.
3. **"Made with" filters and an honest AI disclosure card** (S) [gap]
   Steam's AI disclosure is a buried free-text box. Here it's structured: which parts were AI-assisted (code, art, music, writing), which tools, and how much was hand-edited. Both a filter and a badge. This is the whole point of the site.
4. **Collections and "Play later"** (S)
   Personal shelves, plus shareable lists like "best 5-minute games".

## Feedback loop (where launchers fail creators most)

5. **Structured playtest feedback** (M) [gap]
   Testers fill in a short form after playing (fun / confusion / bugs / "where did you quit?"), and the dev gets a dashboard per build. Steam reviews are thumbs plus rants, and itch comments are scattered. This links straight into the tester keys we already have.
6. **In-game bug reporter SDK** (M)
   A tiny JS snippet (or a URL scheme for native builds) that sends a screenshot, build version and note straight into the project's task board.
7. **Reviews tied to version, with dev replies** (S) [gap]
   Reviews are pinned to the build version they were written for, so "fixed in 1.2" is visible. Review-bombing is limited because only people who have played (downloaded or played in browser) can review.
8. **Devlogs and patch notes as first-class posts** (S)
   Followers get notified in-site and through a Discord webhook to a channel in The Pod. Steam's event system is clunky, and itch devlogs get little visibility.

## Trust & safety (our edge: lean into it)

9. **Public, reproducible scan receipts** (S)
   Every release has a permalink showing the SHA-256, engines, rule versions and dates. Anyone can verify that the download matches the hash. Nobody else shows players this.
10. **Reputation and "first upload" probation** (S)
    A creator's first few uploads get a manual look from a Reef admin and a "new creator" label. That's the human backstop for when the scanners miss something.
11. **Signed releases** (M)
    The owner signs a release with a key held in their browser, and the launcher verifies it. That makes "someone swapped the zip" impossible to hide.
12. **One-click report with automatic pull-down** (S)
    N trusted reports, or a new detection on a rescan, puts a game into quarantine pending review, and its downloaders get a DM through the Discord bot.

## Collaboration (the GitHub half)

13. **GitHub repo sync** (M) [gap]
    Link a repo, and every tagged GitHub Release is pulled in automatically, scanned and offered as a candidate. Each build shows its commit SHA. No more uploading by hand.
14. **Roles per project area plus a team page** (S)
    Credits like "music by", "art by" and "prompting by" go on the game page automatically from project roles. Itch credits are free text, and Steam has none.
15. **Jam mode** (M)
    Time-boxed events with a theme reveal, submission lock, voting by Pod members, and results. The Discord community runs it, and The Reef hosts it.
16. **Key analytics** (S)
    For each key: who redeemed it, downloads, and whether they left feedback. This helps owners decide who to promote from tester to contributor.

## Player experience

17. **Desktop companion (later)** (L)
    A tiny launcher app that installs, updates and verifies hashes, with library sync. Only worth it after web play proves out. A Tauri app would be small.
18. **Version rollback for players** (S) [gap]
    Steam forces updates. Here a player can always download any older *clean* release the owner hasn't hidden.
19. **Cloud saves for web games** (M) [gap]
    A small key-value save API per user per game, so progress follows you between devices. Itch has none, and Steam's needs native SDK work.
20. **Achievements and a profile "reef"** (M)
    A cosmetic profile with coral that grows as you play, review, and ship. Fun, on-theme, and a reason to engage without paid loot.

## Community glue

21. **Discord bot** (M)
    New-release posts, key hand-outs by slash command (`/reef key game:X role:tester`), and playtest pings. This meets people where they already are.
22. **Live "who's playing"** (S)
    Presence on the game page ("3 Pod members playing now"), based on opt-in browser play.

## My top 5 (in order)

1. **Play in browser** (#1): the biggest jump in fun for the least friction, and it fits AI-made web games. It also makes scanning easier, because served web assets are inspectable, unlike opaque .exe files.
2. **Structured playtest feedback** (#5): it completes the loop the tester keys started. Creators get real signal, and this is what makes The Reef better than itch for *making* games.
3. **GitHub repo sync** (#13): the user asked for "notes from GitHub", and this is the real version of that. It removes manual uploads and ties builds to commits.
4. **Discord bot** (#21): accountability and distribution happen in The Pod, and keys by slash command is the killer feature.
5. **Honest AI disclosure card plus "Made with" discovery** (#3): cheap, on-brand, and something no big store does well.
