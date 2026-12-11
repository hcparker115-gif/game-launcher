# The Reef | Five HUD layouts for The Pod

**Build first: Soundings.** A member can go from browsing a cover to answering a tester, then back to the same place in the catalog. It gives those everyday trips visible entrances and gives the browser game the whole width. If the priority shifts to running playtest nights, start with Watch Desk instead.

## Where the current shell gets in the way

- At 1920 px the shell caps at 1480 px, leaving 220 px on each side. A 232 px rail then comes out of that 1480. The 64 px header spends most of its width on “The Pod / Discover,” “Members only” and Pause art. The store search is another trip down the page. [Shell, lines 91–122](../../../web/src/components/shell.tsx#L91) · [Live tokens, lines 61–62](../../../web/src/app/tokens.css#L61) · [Store search, lines 79–89](../../../web/src/app/%28app%29/store/page.tsx#L79)
- The shell has no route to a project conversation or personal inbox. A reporter finds a shipped fix in Library, a tester finds calls there too, and a moderator finds release requests at the review desk. A game page and its player both get the crumb “Discover.” Keep the rail’s written labels, current-page marker and visible site role. [Navigation, lines 12–31 and 55–85](../../../web/src/components/shell.tsx#L12) · [Library, lines 121–149](../../../web/src/app/%28app%29/library/page.tsx#L121) · [Release approvals, lines 34–53](../../../web/src/app/%28app%29/admin/page.tsx#L34) · [Project chat, line 160](../../../web/src/app/%28app%29/projects/%5Bslug%5D/page.tsx#L160)
- At 960 px and below, opening Menu inserts the entire rail, a second wordmark and the account block above the announcement, header and page. Checking where to go moves the thing you were reading. [Shell, lines 47–50 and 93–112](../../../web/src/components/shell.tsx#L93)
- Play repeats the game title as a return link and a heading. The frame has a 420 px minimum height, even on a short landscape phone. Fullscreen targets the frame wrapper, while Report, Restart and the save state are siblings below it. Fullscreen therefore hides precisely the controls a tester needs when something breaks. [Play page, lines 31–42](../../../web/src/app/%28app%29/games/%5Bslug%5D/play/page.tsx#L31) · [Player, lines 151–195](../../../web/src/components/game-player.tsx#L151)

## Shared interaction details

These rules apply to every drawing. Dimensions are logical CSS pixels. Desktop frames represent 1920 × 1080, phone frames 390 px wide. The diagrams are schematic. Names and counts illustrate the layouts.

| Surface | What happens when a member uses it |
| --- | --- |
| Search Reef | Available from every browsing route by a labeled control or Ctrl/Cmd+K. Group results by Games, Projects, Members and Actions. “Lantern” can open a visible game, its team or a member profile. “Redeem a key” opens the existing flow. Preserve the store's local genre/tool filters and the query on Back. Filter results and counts by access on the server. |
| Inbox | A fix goes to the reporter's **Fixed / Still broken** decision. A playtest call names the game, candidate version, question and time estimate, then opens that eligible test build. A release request goes to the authorized staff review and scan evidence. The requester receives the outcome. An @mention opens its project, channel and message. Reading clears unread state. Outstanding work clears when acted on, expired or withdrawn. |
| Account and community | Show avatar or initials, display name and site role (Pod member, Mod, Admin or Owner). Account includes profile, Pause art and sign out. A game or project role appears beside that object. Members opens profile lookup. Staff > Members retains the restricted administration view. Chat starts with a project/channel picker filtered to memberships. |
| Announcements | A staff notice carries its original info/alert tone, a written label and readable full text. During play, reserved chrome shows “Staff notice” or “Staff alert” and opens the text on request. Incoming notices and mentions never take focus from a game. |
| Play and saves | Size the sandboxed iframe to the remaining dynamic viewport, including landscape and safe areas. Keep one mounted frame while a panel opens. Put session controls, reports and the frame inside the element the host fullscreens. Exit returns to this game's detail page. Report opens the existing form against the running build, preserving game-supplied feedback context. Show the real Reef Cloud state as Saved, Saving or Couldn't sync. The failure detail explains browser retry, while test sessions say “Test saves.” Flush queued writes on exit and expose any outstanding sync before leaving. |
| Input | Provide a skip link, visible focus, current-page text or underline, 44 px minimum touch targets, reduced motion and reflow at 200% zoom. In host controls, D-pad moves, primary activates, secondary closes a panel and returns focus. Support ordinary links and Tab without a controller. Reserve a focusable “Game controls” entry next to the iframe. A parent shortcut cannot reliably reclaim input from a focused sandbox. For supported builds, offer a cooperative return-to-host action. Keep a reachable host strip for touch/pointer and browser fullscreen/lock escape available. |

Global multi-entity search, member lookup, message anchors, mention tracking and durable per-member unread state are proposed work. Library already queries fixes and eligible playtests, staff already review the exact build, and the player already separates test and release saves. Reuse those decisions behind each presentation. [Library eligibility, lines 52–65](../../../web/src/app/%28app%29/library/page.tsx#L52) · [Play page, lines 15–29](../../../web/src/app/%28app%29/games/%5Bslug%5D/play/page.tsx#L15)

Use ink-blue surfaces, a thin brass rule for grouping, sapphire for actions and ember for attention. Use Cinzel for the Reef mark and game titles, Inter for destinations and decisions, and mono for versions and counts. The v2 Discover keyframe gives most of the canvas to the cover. Its scan counterpart gives the verdict both an icon and a word. Carry those two choices through every shell. The app imports its own deep-water tokens. The older design tokens document the earlier Pod Arcade palette. [Live theme](../../../web/src/app/globals.css#L1) · [Earlier design](../../DESIGN.md#L19) · [Discover frame](../keyframes-v2/01-discover.html) · [Scan frame](../keyframes-v2/03-scan.html)

## 1. Soundings

One horizontal masthead makes the five places people visit visible alongside a field that can find anything they can access.

```text
Desktop 1920 x 1080
+--------------------------------------------------------------------------+
| REEF  Discover  Library  Workshop v  Pod v  Staff v  [Search] Inbox 3  RV|
+--------------------------------------------------------------------------+
| Staff notice   Maintenance after tonight's playtest                 [Read]|
+--------------------------------------------------------------------------+
|                     THE LAST LANTERN                                     |
|                     [View game]                                          |
|                                                                          |
|                     Browse games   [Search games] [Genre] [Tool]         |
|                     [cover]        [cover]        [cover]                |
+--------------------------------------------------------------------------+
Phone 390
+----------------------------+
| Reef   Search   Inbox 3  RV|
| Staff notice         [Read]|
| The Last Lantern           |
| [View game]                |
| Browse games               |
| [cover]                    |
+----------------------------+
| Discover Library Work More |
+----------------------------+
```

- **Regions.** One 64 px desktop row spans the viewport. Discover and Library are links. Workshop lists Projects, Publish and Access keys. Pod lists Chat and Members. Staff opens Review desk, Games, Members and Site log for authorized users. Search, Inbox and the account sit at the right of this same row. Center the page below within its own reading width. The optional notice occupies its own row.
- **Attention and identity.** Inbox opens a right drawer over the current page. Put “Needs your action” above mentions and release outcomes. Each row shows the game or channel, verb and timestamp. River / Mod opens the account. On phone, RV has an accessible name with the full name and role. Tap it to read both.
- **Phone.** Keep the utility row and a safe-area bottom bar. Work opens the Workshop sheet. More contains Pod and eligible Staff links. Search and Inbox each take a full sheet. Closing returns to the same catalog card and scroll position.
- **Playing.** Replace both navigation rows with a 48 px host strip: Exit, title/version, Reef Cloud, Report a problem, Fullscreen and a menu for Restart and notices. At 390 px retain Exit, save text and Controls, with Report first inside. A narrow brass rule marks where the iframe starts.
- **Input.** Tab follows the masthead left to right. Enter opens each disclosure, Escape closes it to the opener. Controller left/right chooses a destination and down enters its list or page. Drawer focus returns to Inbox.
- **Gain and cost.** The existing header becomes an entrance to both the catalog and the member's work, and the rail's width goes back to the covers. Long names and localized labels can crowd a single row. Collapse Pod and Staff into More before shrinking Search to its labeled button.

## 2. Keel Dock

Put persistent navigation at the foot of the screen, where a thumb or controller can switch from the last game to the next conversation.

```text
Desktop 1920 x 1080
+--------------------------------------------------------------------------+
| Staff announcement                                                 [Read]|
+--------------------------------------------------------------------------+
|  LIBRARY                                                                 |
|  Recently played       [The Last Lantern] [Glasswake] [Cinder Relay]     |
|                                                                          |
|  Downloaded            [cover] [cover] [cover]                           |
|  Made by your teams    [cover] [cover]                                   |
|                                                                          |
+--------------------------------------------------------------------------+
| REEF | Discover  Library  Workshop  Pod | Search | Inbox 3 | River / Mod |
+--------------------------------------------------------------------------+
Phone 390
+----------------------------+
| Staff announcement   [Read]|
| Library                    |
| Recently played            |
| [The Last Lantern]         |
| [Glasswake]                |
+----------------------------+
| Play  Library Find Inbox Me|
+----------------------------+
```

- **Regions.** A reserved 72 px dock below the scrolling page contains the mark, four destinations, Search, Inbox and account. Workshop opens Projects, Publish and Access keys above the dock. Pod opens Members and project Chat. Staff tools are in the role-labeled account menu. Staff notices take the top edge only while active. The page supplies its own heading.
- **Attention and identity.** Search opens a launcher above the dock. Inbox opens an anchored list with Fixes, Playtests, Releases and Mentions filters and their action links. The staff account also links to outstanding approvals. Keep the trigger visible while the tray is open so the member can close it in place.
- **Phone.** Play opens Discover. Find opens global search. Me shows the full account, a Workshop group, Pod links and eligible staff tools. Inbox is a full-height sheet above the dock. Reserve content padding for the dock and phone safe area, including after the last card. A focused search field moves above the software keyboard.
- **Playing.** The dock becomes a 52 px transport row below the iframe. Exit occupies its usual left edge. The center reads “Test saves · Saving” or the current release status. Report and Fullscreen stay on the right. At phone widths group Fullscreen, Restart and staff notices under More, retaining Report. Achievement text can replace the dock's title briefly without covering a game's bottom-corner controls.
- **Input.** Offer a first-focus “Go to dock” link. The D-pad moves horizontally inside the dock and up into its open tray. Opening and closing a tray preserves the originating item. With host focus, a controller Menu action moves between the dock and the last focused card.
- **Gain and cost.** Library and Inbox each take one thumb tap from any phone page. Desktop members must learn to look down. Keep the dock fixed and labeled, and reserve its height even when a page contains only one card.

## 3. Chart Folio

Treat the launcher as a two-page atlas: choose a collection or object on the left and read, play or work on it on the right.

```text
Desktop 1920 x 1080
+-----------------------+--------------------------------------------------+
| REEF   [Search Reef]  | Library / The Last Lantern                       |
| [Library          v]  | Staff announcement                        [Read] |
+-----------------------+--------------------------------------------------+
| Recently played       | THE LAST LANTERN                                 |
| > The Last Lantern    | cover         [Play] [Download]                  |
|   Glasswake           | v0.8.4   Scanned Clean   [Scan report]           |
| Downloaded            |                                                  |
|   Cinder Relay        | Releases   Reports   Reviews   Scores            |
|                       |                                                  |
| Inbox 3   River / Mod |                                                  |
+-----------------------+--------------------------------------------------+
Phone 390 (object open)
+----------------------------+
| < Library   Search  Inbox 3|
| Staff notice         [Read]|
| The Last Lantern           |
| [Play]  [Download]         |
| Scanned Clean   [Report]   |
| Releases / Reviews         |
+----------------------------+
```

- **Regions.** A 320 px left pane holds Search, a labeled collection selector and the collection's actual objects. Discover lists games. Library groups recently played and downloaded titles. Projects lists teams with Publish and Access keys above them. Pod lists Members and Chat channels. Eligible Staff lists its tools. Selection loads the normal linked page in the large right pane. Open a collection heading to see its full overview. The right header shows the path and any staff banner.
- **Attention and identity.** Inbox in the left footer switches the object list to fixes, calls, approvals and mentions. Select one to read the corresponding build, report or conversation on the right. Global search temporarily replaces the object list with grouped results. Clearing it restores the previous list. The footer account exposes name, role and settings.
- **Phone.** The collection list and selected object become consecutive screens. The detail bar's back link names the list and restores its scroll and selected item. Search and Inbox remain reachable on detail. The collection screen shows the selector and the account footer. Direct links offer the parent collection even when the browser has no previous entry.
- **Playing.** Fold the object list away. A top binding strip keeps Exit, game/version, Reef Cloud and a **Build log** button. Build log opens Report a problem, the staff notice, Fullscreen and Restart beside the running frame, or in a sheet on phone. Exit always returns to the game detail, with the original collection selection intact.
- **Input.** Use lists of real links. Tab visits the selector and list before the reading pane, with a skip-to-detail link. In controller mode, up/down selects an object, primary opens it and moves focus to its heading, and secondary returns to the selected object. Keyboard focus alone never changes the loaded game.
- **Gain and cost.** A tester can compare three builds or move between team conversations while keeping their place. The 320 px list spends more width than today's rail. Fold it into a list/detail stack whenever the detail would have less than 720 px.

## 4. Watch Desk

Give time-sensitive work a persistent right-hand watch list so a tester or moderator can see what needs a reply while browsing anywhere.

```text
Desktop 1920 x 1080
+---------------------------------------------------+----------------------+
| REEF  [Go to v]  Discover        [Search Reef]    | River / Mod          |
+---------------------------------------------------+----------------------+
| Staff alert   Tonight's test build changed [Read] | INBOX     [Collapse] |
+---------------------------------------------------+----------------------+
| THE LAST LANTERN                                  | Fix to confirm       |
| [View game]                                       |  Lantern v0.8.4      |
|                                                   | Playtest call        |
| Browse games                                      |  Glasswake, ~10 min  |
| [cover]          [cover]          [cover]          | Release approval     |
|                                                   |  Cinder Relay v1.1   |
|                                                   | @River in #testing   |
+---------------------------------------------------+----------------------+
Phone 390
+----------------------------+
| Go to  Discover  Find   RV |
| Staff alert          [Read]|
| The Last Lantern           |
| [View game]                |
| Browse games               |
+----------------------------+
| Inbox 3   1 fix to confirm |
+----------------------------+
```

- **Regions.** The left workspace contains a 56 px route bar, the staff banner and the page. Go to opens a labeled directory with Play (Discover, Library), Workshop (Projects, Publish, Access keys), Pod (Chat, Members) and authorized Staff tools. Search opens results over the left workspace. The rightmost 320 px holds the account above an independently scrollable personal inbox.
- **Attention and identity.** Each item names both the object and the next decision. Choosing a fix opens the report on the left while its row stays selected on the right. Mentions open the source message. Approval opens the build's evidence. Playtest opens the candidate brief before launching. Collapse hides the whole watch column and brings the account and Inbox button into the route bar.
- **Phone.** Convert the right column to a 48 px bottom button with unread count and one outstanding action, or simply “Inbox” when clear. Tap opens the full queue. The signed-in name and role move into the avatar menu. Keep alerts immediately below the route bar.
- **Playing.** Close the watch list by default. A top session strip keeps Exit, Reef Cloud, Report and an Inbox button. Expand Inbox to read alongside the iframe on a wide screen. The Report button uses that same pane for the build-bound form. On phone, use a host sheet with a Return to game button. Fullscreen, Restart and notices sit in session controls. New items update the count quietly without reopening the pane.
- **Input.** Name the main and inbox landmarks. Offer “Go to inbox” and “Return to page” links that remember the last focused item on each side. Controller left/right can cross between columns from their headings. Incoming items accumulate behind “Show new items” while a person reads the queue.
- **Gain and cost.** On a playtest night the moderator sees the next approval without losing the current one. The inbox takes cover space and can turn leisure browsing into a task list. Remember the member's collapse choice and default to collapsed when the page would have less than 800 px.

## 5. Chart Index

A single labeled Index button opens a full-screen map of the site, leaving each destination with only a narrow location bar.

```text
Desktop 1920 x 1080 (Index open)
+--------------------------------------------------------------------------+
| REEF   [Close index]   Return to Library       [Search Reef]    River/Mod |
| Staff announcement                                                 [Read]|
+------------------+------------------+----------------+-------------------+
| PLAY             | WORKSHOP         | THE POD        | INBOX 3           |
| Discover         | Projects         | Chat           | Confirm a fix     |
| Library          | Publish          | Members        | Join a playtest   |
|                  | Access keys      |                | Read a mention    |
|                  |                  | Staff tools    | Review a release  |
+------------------+------------------+----------------+-------------------+
|                         [Return to Library]                              |
+--------------------------------------------------------------------------+
Phone 390 (Index closed)
+----------------------------+
| Index   Library  Find  In 3|
| Staff notice         [Read]|
| Recently played            |
| [The Last Lantern]         |
| Downloaded                 |
| [Glasswake]                |
+----------------------------+
```

- **Regions.** At rest, a 48 px bar holds Index, the current location, Search, Inbox and account, with a banner underneath when needed. Index opens an opaque chart sheet across the viewport. Brass rules divide Play, Workshop, The Pod and Inbox. Staff tools appear in The Pod for authorized members. Keep each destination as a written link. The underlying page retains scroll and focus.
- **Attention and identity.** Search enters the Index with the query field focused. Results replace the directory columns. Inbox enters the same sheet focused on a chronological feed of fixes, calls, approvals or outcomes, and mentions. Each has one labeled destination. The account in the Index header opens profile, role and settings. Inbox count is visible even with Index closed.
- **Phone.** The location bar becomes Index, location, Find and Inbox (drawn as “In 3”). Show the account at the head of the open Index. Stack the four groups, keeping all group headings visible as disclosure buttons. Direct Search and Inbox buttons open their sections immediately. Close returns to the exact page item.
- **Playing.** The Index yields to a bottom strip with Exit, Reef Cloud, Report and Index. Open Index on the **Session** group with Return to game, Fullscreen, Restart and staff announcement first. Opening the directory preserves the frame. Selecting a different destination makes leaving the running game explicit. At 390 px use short labels with full accessible names.
- **Input.** Use a named modal with a visible Close button. Tab reads down each directory column, D-pad arrows move between adjacent groups, and Escape/secondary restores the opener. At high zoom the same groups stack in reading order. No radial gestures or memorized shortcuts are required.
- **Gain and cost.** Each page gets a full-width canvas, and a first-time member can see where to play, publish or redeem a key in one view. A familiar destination usually takes two activations and the map hides the page during the choice. Keep Search and Inbox as direct entries for frequent trips.

## Ranking for The Pod

1. **Soundings** — Best default for a mixed community. Discover, Library, Search and Inbox stay in sight, and the same masthead can shrink to a credible play strip.
2. **Keel Dock** — Best for repeat players. Phone and controller users reach Library and the game controls along the same edge.
3. **Watch Desk** — Best for a busy release or playtest night. A moderator can inspect one build while keeping the next decision visible.
4. **Chart Folio** — Best for project-heavy members who move among related objects. Two-pane continuity earns its space during comparisons, less often during casual discovery.
5. **Chart Index** — Best for uninterrupted art and small screens. Opening a map for routine navigation adds a step to more trips than the other options.
