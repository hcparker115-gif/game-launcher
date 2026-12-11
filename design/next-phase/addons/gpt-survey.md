# What The Reef should borrow from game launchers

**Mock up First Move, Gameplay Stills, and View as Member first.** A player sees what Lantern Dive actually looks like and knows how to turn. Its maker can see exactly what a friend with a tester key will land on. All three work with one game and one other person. The next two picks answer equally practical questions about accessibility and finding a teammate.

Ranked as of 10 December 2026. Rank weighs who benefits in the next few releases, how often the need recurs, and who has to maintain it. **S** means a small addition to an existing Reef screen or data model. **M** means a new workflow, review step, or bounded integration. **L** means ongoing integration across games or an outside platform. Example screens use Reef Originals and illustrative settings, versions, and timings. In every shared view, the recipient’s current membership, game access, and build eligibility govern what appears. A shared URL carries no key or play token.

## Ranked add-ons

### 1. First Move · S

Kongregate puts “How to Play” beside browser games. Give each Reef release one objective and up to three maker-written controls. A friend following a Discord link to Lantern Dive should know how to turn and why pearls matter before spending their first lantern. The same card can open from the existing player menu. The host cannot infer controls from an arbitrary game, and a changed control scheme needs revised copy. [Kongregate game page with How to Play](https://www.kongregate.com/en/games/iraldir/i-c-u)

**Mockup** — Lantern Dive’s game page, with “Tap to turn,” “Hold to dive faster,” and “Collect pearls to refuel” beside Play in browser.

### 2. Gameplay Stills · M

itch.io gives creators a screenshot column, and Game Jolt lets developers show mechanics through media posts. Reef already has approved cover art and banners. Give a team two or three captioned frames from the playable release so a visitor can see the scale of the board, the text, and an actual turn behind the AI-painted cover. Teams supply the images and identify the build. Reuse image processing and staff review, and flag stills for replacement when the build changes. [itch.io page layouts](https://itch.io/docs/creators/design) · [Game Jolt developer media examples](https://ssr.gamejolt.net/p/devlogs-early-access-feeds-and-way-more-build-an-audience-as-y-dgdrxxr5)

**Mockup** — A Tidepool Merge detail page with the tide about to shift one row, a caption explaining the arrow, and two selectable frames under the board.

### 3. View as Member · M

Newgrounds lets creators preview the published submission and limits what preview testers can see. On Reef, the owner could switch among an ordinary Pod member, a viewer, and a tester before telling someone where to click. This catches the costly mix-up where the owner sees a clean candidate while their friend sees only the released build. Render a read-only projection through the same visibility rules as the real page. Only a signed-in recipient can establish their actual grants and remaining allowance. [Newgrounds project preview](https://www.newgrounds.com/wiki/help-information/content-submission/project-system)

**Mockup** — The owner previews Reef Wardens as “Pod member · no key,” with v1.2 playable and a private owner-only caption explaining that testers can also see v1.3.

### 4. Play Your Way · M

Steam lets people filter by accessibility features and added “Playable at Your Own Pace” in its 2026 category update. The Xbox PC app also surfaces game accessibility tags. Give Reef makers a short release checklist such as keyboard-only, single-pointer play, adjustable text, and no timed inputs. A member can select a need and see the maker’s explanation before launch. Preserve “unknown” for unassessed builds. A clean scan, reduced-motion site artwork, and gamepad permission establish none of these capabilities inside the game. [Steam accessibility search](https://store.steampowered.com/news/posts/?enddate=1750097536&feed=steam_) · [Valve’s category update](https://steamcommunity.com/groups/steamworks/announcements/detail/514106380538349111) · [Xbox PC app tags](https://news.xbox.com/en-us/2025/07/09/accessible-games-initiative-tags-xbox-interview/)

**Mockup** — Discover with “Single pointer” selected and a Lantern Dive result expanded to show the maker’s note that faster descent requires holding the button.

### 5. Open Crew Roles · M

The Newgrounds Collabinator matches creators who want to work together. Put one owner-published opening on a Reef project, with a deliverable, rough commitment, and “I can help.” A member can offer a half hour of audio work without joining a private team to read its board. The owner chooses what The Pod sees, closes the opening when filled, and issues the existing contributor key separately. [Newgrounds Collabinator](https://www.newgrounds.com/collab)

**Mockup** — A Pod-visible posting reading “Reef Wardens needs three coral tower sounds,” with a 30-minute estimate, an owner, and “I can help.”

### 6. Same Run · M

Roblox deep links can pass launch data so a recipient starts at a particular place or in a particular scenario. Reef’s own games already use seeded randomness. Let a member send a friend the same Tidepool starting board in Discord, even across time zones. Link a game-approved mode, explicit seed, and rules version. The game must implement deterministic setup. If the compatible build is withdrawn, explain that the board has expired. [Roblox launch data](https://create.roblox.com/docs/production/promotion/deeplinks) · [Reef’s seeded game engine](../../../games/shared/engine.ts)

**Mockup** — A received Tidepool link opens a board preview with the crab and rocks in place, “Seed 4821,” and “Play this board.”

### 7. One-Round Time · S

Playnite’s HowLongToBeat extension brings completion estimates into the library. For The Pod, the useful unit is one round, map, or puzzle. A maker can tell someone with five minutes whether they can finish a dive before leaving voice. Use a maker-supplied range, label the unit, and allow “open-ended.” Session heartbeats cannot distinguish a finished run from an abandoned one. [Playnite HowLongToBeat extension](https://github.com/Lacro59/playnite-howlongtobeat-plugin/blob/master/README.md)

**Mockup** — A Discover result for Lantern Dive reads “One dive · about 3–5 min · maker estimate” next to a Reef Wardens card measured per map.

### 8. Game Notebook · S

Steam’s 2023 overlay added persistent per-game notes and pinning. A Reef player could keep a private puzzle clue or tower pairing and reopen it beside the same game next week. Start with one plain-text note per member and game, accessible from the game page and the player’s More menu. Editing moves keyboard focus out of the frame. Only a cooperating game can reliably pause while the player types. [Valve’s overlay notes and pinning](https://store.steampowered.com/news/posts/?enddate=1688059083) · [Reef player](../../../web/src/components/game-player.tsx)

**Mockup** — Reef Wardens remains visible beside a narrow “My notebook” panel holding the player’s line, “Try a Lantern tower before the Oil Rays.”

### 9. Starter Projects · M

Roblox Studio starts creators from working templates with mechanics already wired up. Offer two maintained, remixable HTML5 starters built around Reef’s own bridge. A first-time team could give its AI tool a working folder with relative assets and one scene, then replace the scene without guessing how Reef hosts it. Each kit needs a named maintainer and clear reuse rights. Every derivative goes through the normal build scan and release review. [Roblox Studio templates](https://create.roblox.com/docs/resources/templates) · [Reef Originals and shared bridge](../../../games/README.md)

**Mockup** — A new project opens on “Start with a puzzle,” with a playable sample board, the starter’s contents, and “Download starter.”

### 10. Launch Preferences · M

The EA app exposes per-game launch options, and Heroic lets players pick a compatibility runner for each title. Borrow the per-title settings page. A Reef game could advertise “Start muted” or “Reduced motion” so a member’s choice applies from its first frame, including while they are listening to friends in Discord. Each opted-in build must declare and apply those choices before starting audio or animation. Omit controls the build cannot honor. [EA app game properties](https://help.ea.com/en/articles/platforms/download-and-play-ea-app-games/) · [Heroic per-game configuration](https://heroicgameslauncher.com/faq)

**Mockup** — A compact preferences panel beside Play shows “Start muted” on and “Use reduced motion” on for this release of Lantern Dive.

### 11. My Shortlist · S

Epic supports library favorites, Battle.net lets players arrange favorites, and GOG Galaxy supports custom library views. Give Reef members one small ordered shelf for “I want to try this,” including accessible releases they have never launched. People can file a recommendation during a Discord conversation and come back when they have time. Check access again when rendering the shelf and opening a game. One list is enough for a small catalog. [Epic library management](https://www.epicgames.com/help/c-32735058/c-Trending_0/gestione-della-libreria-a14280729) · [Battle.net favorites](https://news.blizzard.com/en-us/article/23583668/welcome-to-the-new-battle-net) · [GOG Galaxy custom views](https://www.gog.com/galaxy)

**Mockup** — A Library shelf titled “My shortlist” shows two hand-ordered games, with an accessible “Move up” action on the second.

### 12. Hint Cards · S

Ubisoft Connect introduced Smart Intel to give contextual help for difficult moments. Reef could use maker-authored, spoiler-folded hints: choose a map or puzzle, reveal a nudge, then decide whether to see the solution. That lets a two-person team answer a recurring question once. Manual topic selection works for any title. Automatically choosing a hint would require the game to report its current level. [Ubisoft’s Smart Intel design](https://news.ubisoft.com/en-us/article/22dyMZGX7qNmFF62It60JB/ubisoft-connect-the-new-generation-of-ubisoft-services)

**Mockup** — A Kelp Gate hint card reads “Watch the route after the tide turns,” with the stronger hint still folded under “Reveal next hint.”

### 13. Jam Submissions · M

itch.io jams tie a maker brief to project submissions and a gallery. Use that pattern when Pod teams agree to make games from the same prompt. One host posts the constraint and deadline, teams submit an exact build, and members can later play the approved entries together or individually. Staff may still be reviewing an on-time submission at closing time. Keep its submission timestamp and expose its game only after approval and an access check. [itch.io jam hosting and submissions](https://itch.io/docs/creators/game-jams)

**Mockup** — The host’s “One Button, One Tide” submission sheet shows two playable entries and one on-time entry privately marked “Awaiting staff review.”

### 14. Level Shelf · L

Steam Workshop’s 2026 browsing redesign brought larger previews, item-type filters, and Quick View. Try one version of that experience inside Tidepool Merge: makers submit a hand-built board and members inspect the starting layout before playing. Start only when a game team wants to maintain a level format. Accept bounded board data, validate it against the game’s versioned schema, and review submissions. Every supported game needs its own loader. [Valve’s Workshop redesign and screenshots](https://steamcommunity.com/app/766/announcements/) · [Workshop interface example](https://clan.fastly.steamstatic.com/images/3284297/9c156d287bd6b5a13afb497a282e10d13d001143.png)

**Mockup** — In Tidepool’s Level Shelf, an open Quick View shows a member’s “Crab Crossing” layout, move limit, compatible rules version, and Play.

### 15. Clip Bench · L

Steam Game Recording pairs footage with manual and game-emitted timeline markers. A Reef maker could record a short demo, mark the instant two coral towers fuse, and export a clip to share themselves. Start with a user-initiated tab recording and local export. A sandboxed frame’s pixels are inaccessible directly to the parent. A cooperating game can export frames, or a supported browser can capture a surface the user explicitly selects. Capture may include the Reef UI, and past action is lost unless recording was already running. [Steam Game Recording and timeline examples](https://store.steampowered.com/gamerecording) · [Browser capture permission and limits](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getDisplayMedia)

**Mockup** — One clip editor shows a coral fusion frame, a 12-second selection around the maker’s marker, the recorded tab boundaries, and “Export clip.”

### 16. Pod Activity · L

Discord Activities run web apps in a channel through the Embedded App SDK. Rich Presence can show game state to people who can see a member’s activity. Pilot one approved Reef Original as an Activity so friends already in voice can each try the same board. Discord app configuration, proxy-compatible assets, scoped authentication, and a compatible game are prerequisites. Each participant needs a Reef access check. Start with a generic presence label so private project titles stay private. Shared simulation would be separate game work. [Discord Activity architecture](https://github.com/discord/discord-api-docs/blob/main/developers/activities/how-activities-work.mdx) · [Discord Rich Presence](https://github.com/discord/discord-api-docs/blob/main/developers/platform/rich-presence.mdx)

**Mockup** — Inside The Pod’s voice channel, a Tidepool Activity offers “Start this board” with the seed and a short note that each participant plays independently.

### 17. Art View · S

Steam’s October 2026 stable client added Big Art Mode to the Big Picture home screen. Playnite supports saved filters in its fullscreen interface. Offer an optional Reef Library view with one large approved image, an obvious focus outline, and arrow-key navigation. It could work well for someone browsing on a TV. Put it last because Reef already has prominent art. Keep keyboard navigation in the launcher and hand focus to the game on Play. In-game controller support depends on the title. [Valve’s October stable release](https://www.steamdeck.com/en/news?p=4&pubDate=20261013) · [Playnite fullscreen filter presets](https://api.playnite.link/docs/manual/features/filtersAndFiltersPresets.html)

**Mockup** — A TV-distance Library view focuses a single Lantern Dive image, with two neighboring covers, a visible focus ring, the title, and Play.

## Features to pass over

| Launcher feature | Why it is a trap for The Pod |
| --- | --- |
| Steam Personal Calendar | It graduated from Steam Labs in October 2026 and recommends recent and upcoming releases using players with similar habits. A handful of teams shipping irregularly produces empty weeks and too little evidence for personal recommendations. [Valve’s explanation](https://partner.steamgames.com/doc/marketing/visibility/personalcalendar) |
| Discord Quests and Ubisoft Connect reward currencies | Quests can reward watching, playing, or streaming. Ubisoft’s challenges can pay out currency or items. Paying Pod members in points for leaving a tab open would buy activity while obliging somebody to supply rewards. [Discord Quests](https://support.discord.com/hc/en-us/articles/22225719947543-Discord-Quests-FAQ) · [Ubisoft challenges](https://www.ubisoft.com/en-us/help/connectivity-and-performance/article/challenges-and-rewards-in-ubisoft-connect/000071610) |
| GOG Galaxy’s cross-store library | Combining outside libraries solves a real ownership problem for PC players. It would fill this private launcher with titles The Pod cannot host, inspect, or grant access to. [GOG Galaxy](https://www.gog.com/galaxy) |
| Lutris install scripts and Heroic’s Wine manager | They make desktop software runnable across systems. The browser cannot install those runners, and maintaining recipes for members’ machines offers little to the teams publishing HTML5 builds. [Lutris installation model](https://lutris.net/about) · [Heroic runner management](https://heroicgameslauncher.com/faq) |
| A Playnite-style extension directory | Native library and metadata plugins suit a general-purpose launcher. Giving independently supplied extensions access to a signed-in Reef shell would require a new permission, review, and maintenance system. The two maintained starter projects above serve authors at much lower cost. [Playnite add-on directory](https://playnite.link/addons.html) |
| Battle.net friends, groups, and presence roster | A second social graph gives members two places to look for the same people and makes an empty roster conspicuous. Discord already owns the conversation and the member’s visibility choices. [Battle.net social features](https://news.blizzard.com/en-us/article/21124623/new-ways-to-connect-through-blizzard-battle-net) |
| An always-on Steam-style replay buffer | “Save the last minute” works when a client has already been recording. A browser tab cannot silently acquire display capture, and retaining everyone’s video would create storage and privacy costs. The maker-operated Clip Bench has a clear start and owner. [Steam recording modes](https://store.steampowered.com/gamerecording) · [Browser capture rules](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getDisplayMedia) |
| Ranked itch.io jam voting | A tiny pool of teammates voting on one another produces a fragile ordering and predictable social pressure. A theme, a deadline, and playable submissions give a Pod jam a useful finished artifact on their own. [itch.io ranked and unranked jams](https://itch.io/docs/creators/game-jams) |
