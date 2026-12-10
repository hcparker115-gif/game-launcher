# Pod Arcade

Pod Arcade is the shared arcade for The Pod. The game art gets the visual weight of a box on a shelf. The launcher and workshop use restrained surfaces, readable metadata, and a consistent place for the next action. Signal Drift, its team Salt Relay, and member River Vale connect the seven examples.

## Walkthrough

Open the HTML files directly. Each contains its styles, icons, artwork and prototype logic. Google Fonts is the only remote dependency. System font fallbacks work offline. Page refresh restores sample data. Only the theme preference persists when the browser allows local storage.

| Screen | Inspect |
| --- | --- |
| [Sign-in gate](keyframes/01-signin.html) | Sign in with Discord opens the sample account chooser. River enters Discover. Guest reaches the membership denial. Open `#denied` for the denied frame. |
| [Discover](keyframes/02-store.html) | Explore the featured game, search by game or team, combine genre and AI tool filters, and clear an empty result. The Signal Drift card opens the full game page. The other covers open game summaries. |
| [Game](keyframes/03-game.html) | Enlarge the gallery, inspect the Clean report, expand the engine results, read the releases, and follow the team to its workspace. Play opens a preview of the installed build. |
| [Library](keyframes/04-library.html) | Switch between all owned and installed games. Install Night Circuit to see it appear in Installed. Open Salt Relay from My projects. |
| [Publish](keyframes/05-upload-scan.html) | The initial frame freezes during AV scanning. Back to files and Back to details expose the earlier steps. Play scan sequence, or choose the quarantined sample. A clean verdict unlocks the final review. |
| [Project](keyframes/06-project.html) | Switch between Board, Members and Releases. Change threads, send a reply, simulate a failed send, and retry the same message. |
| [Access keys](keyframes/07-keys.html) | Filter issued keys, create one, copy it, preview its terms and redeem it, or revoke it. Open `#redeem` for the recipient screen. The sample code `POD-DUNE-7X4M` grants tester access to Signal Drift. |

## Identity and tokens

A tilted capsule with three small cuts forms the Pod Arcade mark. Use it upright relative to the wordmark’s baseline, with just the capsule tilted 26°. It also reads at 37 × 23 px as a launcher icon. Use the original game imagery at large sizes. It supplies the grain and color in the shell. Tables and status reports have uninterrupted, solid backgrounds.

[Semantic tokens](tokens.css) are the source for both themes. Map Tailwind color utilities to `var(--…)` so the same component follows the root theme attribute. The HTML embeds the same declarations to make each file portable.

| Purpose | Dark | Light |
| --- | --- | --- |
| Canvas / first surface | `#10130F` / `#181C17` | `#F4F4EA` / `#FFFFF8` |
| Primary text / secondary text | `#F3F3E9` / `#B3BBAC` | `#192018` / `#515D4C` |
| Primary action / its label | `#D2FA67` / `#18200E` | `#3D6418` / `#FFFFFF` |
| Clean / Pending / Quarantined ink | `#94E6AF` / `#FFCE79` / `#FFA8A0` | `#195D37` / `#724900` / `#972C2C` |

Barlow Condensed 700 sets short headings and game names. DM Sans sets instructions, menus, forms, and chat. IBM Plex Mono sets dates, fingerprints, counters, and version tags. Keep 12 px as the floor for essential metadata, 14–16 px for body copy, and mixed case for multiword data. Uppercase is reserved for page titles and short labels. Full SHA-256 strings wrap at arbitrary character boundaries.

## Shell and responsive layout

At 1440 px, a 212 px sticky rail holds the brand, Play and Workshop navigation groups, and the signed-in member. A 65 px topbar carries the workspace breadcrumb, membership context, and theme switch. The main column has fluid 16–48 px side gutters. Keep the selected navigation item visible with a filled background, accent ink, and `aria-current`.

- Use three equal columns for catalog cards. Use a 1.65 to 0.9 split and a 20 px gap for a main work area and a contextual panel. Outer cards have a 14 px radius, controls 8 px, and featured art 20 px. Pill shapes are reserved for identity and compact status.
- At 1150 px the rail narrows to 178 px. At 960 px it becomes a labeled Menu disclosure above the topbar. Menu precedes content in keyboard order.
- At 740 px content and context stack. On the game page, the scan report comes immediately after the hero. At 520 px cards and task lanes become single columns and key rows become labeled records. Keep the table’s native headers for assistive technology.
- Keep hero copy on a dark scrim across themes, with the scene’s focal subject toward the opposite edge. On phones the scrim runs bottom-up. Decorative backgrounds can crop. Gallery enlargement preserves the media’s subject and supplies a caption.

## Component states

| Component | Behavior |
| --- | --- |
| Primary action | One filled lime action for the current decision. Hover lightens the fill. Focus draws a 3 px ring with a 4 px offset. Disabled publish controls sit beside the specific reason. |
| Secondary action / navigation | Outlined controls support edits and secondary destinations. Selected segments have a visible underline and pressed state. An inline text link is underlined. |
| Search / select | A persistent label names the field. Results and count update together. Zero results retain the query and filters, and offer Clear filters. |
| Game card | Cover, team, game title, genre, AI tool and scan badge share one activation target. Hover increases border contrast. The game title provides the accessible name through the visible card content. |
| Status badge | Shield and check for Clean, clock for Pending, stop octagon for Quarantined. Each includes the written verdict. The primary-action lime is distinct from the mint Clean state. |
| Native modal | A named heading, close button, native focus containment, Escape dismissal, and return to the opener. Long forms scroll inside the dialog on small screens. |
| Chat reply | Sending, Sent, and Failed to send have visible text. Failed replies retain the message and expose Retry inline. Retrying updates that row. |
| Activity and release rows | Put the event or version first, then author or notes, then time. Signed-in people have initials plus a written name. Role names stay visible on the Members view. |

The tested dark/light text-on-canvas contrast ratios are 16.76 and 15.05. Muted text on the strongest neutral surface measures 6.14 and 5.23. The three verdict pairs range from 7.48 to 9.18 in dark and 6.18 to 6.66 in light. Use the separate control border for input boundaries. Maintain full keyboard access and readable 200% zoom in production.

## Interaction keyframes

### Membership

Show one authentication action. After the provider returns, check The Pod membership. Members enter Discover. For a non-member, explain which server is required, how to request an invite, and how to retry with another Discord account. The prototype account chooser stands in for the provider round trip.

### Game, library and release security

Signal Drift v0.8.4 is published and installed. The game report identifies its artifact, version, UTC completion time, full SHA-256, engine coverage and count of detections. Expand the result summary to inspect individual engine outcomes. A production implementation should draw engine names, completed counts, verdicts, and timestamps from the scan record. The 68-engine count is sample data.

The same primary-action position can hold Download for an owned, uninstalled build and Play for an installed one. Library distinguishes owned from installed and surfaces project membership separately. For a candidate under review, show Pending and the completed checks. For quarantine, show the flagged check and the owner’s next action; both states keep distribution locked.

### Publish and scan

| Phase | Evidence on screen | Next action |
| --- | --- | --- |
| Details → Files | Game title, version and release notes, then archive, platform and size | Select the candidate artifact and start its scan. |
| Queued | Job accepted, waiting for a worker | Keep the candidate visible and allow inspection. |
| Static analysis | Fingerprint, recognized file type, archive validation, unpacked-file count | Advance when the candidate manifest is ready. |
| Multi-engine AV | Completed engines and actual total, numeric progress, segmented bar | Show intermediate evidence while Pending. |
| YARA rules | Match count, or the policy rule and affected artifact | A blocking match produces Quarantined. Mark later checks skipped if they did not run. |
| Sandbox / behavior | Behavioral result for this candidate | Wait until required checks finish. |
| Verdict → Publish | Clean, Pending, or Quarantined with matching icon and explanation | Clean unlocks a separate publish confirmation. Replacing the archive starts a fresh scan. |

Announce milestone changes through a polite status region. Keep progress text visible beside the meter. An unavailable engine or interrupted job needs a retry state and a locked publish action while required evidence is missing. The server must bind publication and downloads to the exact approved artifact digest. The scan choreography in the mock is local sample data.

### Collaboration

The workspace opens on the board. Each task shows its issue ID, title, assignee and lane. Members exposes roles. Releases links creators to publish and shows each release verdict. Threads remain beside the board on desktop. Changing threads changes the conversation and reply destination. Return a failed reply to Sent in place after retry. The activity feed records work on the project separately from conversation.

### Access keys

1. Create key opens a modal for a human-readable label, one game or project, a role, maximum uses, UTC expiry, optional USD price per use, and optional redemptions per hour. The allowed grants are Viewer, Tester, Contributor and Admin. Show the generated code in a copyable success dialog.
2. In the manager, show the code suffix, scope, role, consumed versus allowed uses, expiry, terms, and status. A partially redeemed key remains Active. Used means exhausted. Expired and Revoked have separate labels. Confirm revocation with the key label and its effect.
3. A member pastes a code and selects Review key. Show the destination, role, remaining uses, expiry and cost before acceptance. Recheck terms and availability at acceptance, then show the granted role and destination. Production should apply the grant and increment usage together.
4. Keep the code editable after an unknown, expired, exhausted or revoked result. The sample key can be redeemed once per viewer in the current preview. The demo clock is 09 Dec 2026 UTC. Prices and hourly limits illustrate terms. Real billing and quota enforcement belong to the service.

## Motion

Use 120 ms for hover/focus feedback, 200 ms for a panel change, and up to 360 ms for intentional emphasis. Prefer a steady progress bar and explicit stage transitions to a continuously cycling loader. A one-second step interval makes the prototype pipeline easy to inspect. Production stage changes should follow scan events. Reduced motion removes transitions and decorative animation while keeping status updates.

## Implementation review and owner decisions

At handoff, the shared implementation’s domain model has the four grantable key roles, plus Owner, and scan steps for hashing, unpacking, ClamAV, YARA, heuristics and sandbox execution. Map actual evidence to the displayed rows. If the deployment runs one antivirus engine, report one. The UI should expose additional engines as they become available.

The design assumes revoking a key prevents future redemptions while existing grants continue. Decide whether paid invitations use in-app checkout or record an externally agreed price, whether hourly limits apply per key or per member, and who can distribute a build after a mistaken quarantine is resolved.

## Art source

The built-in image generator produced an original four-cover sheet and a two-panel gameplay sheet. JPEG crops are embedded under `--art0` through `--art5` in the keyframes that use them. The standalone files contain every crop required to reproduce their screens.

<details><summary>Generation prompts</summary>

**Game covers**

Create one landscape 3:2 game-art contact sheet composed of FOUR exactly equal landscape quadrants in a tight 2-by-2 grid. No gutters, borders, letters, numbers, emblems, watermarks or UI. Four original independent videogame key art scenes, nostalgic 1990s science fiction paperback airbrush with screenprint grain, strong flat-color silhouettes and beautiful atmospheric detail. TOP LEFT: Signal Drift, lonely retrofuturist large burnt-orange space rover with aerial and big ribbed black wheels driving right through a vermilion salt desert, enormous pale orange setting sun, sunset-red mountain ridges, open dark burgundy sky on left, rover on right. TOP RIGHT: Night Circuit, sleek cyan racing car from behind, deep cobalt nighttime turnpike and overhead violet luminous track gates. BOTTOM LEFT: Mosslight, little golden cloaked botanist exploring moss-covered towering greenhouse ruins, dense jade foliage, green sunbeams. BOTTOM RIGHT: Tidal Archive, a pale cream bathysphere hanging over deep royal blue submerged brutalist research station, schools of golden fish and shafts of turquoise light. All four are widescreen scenes, strong individual palettes and covers which can be cropped independently.

**Gameplay stills**

A two-panel diptych game screenshot sheet, landscape 3:2 divided into TWO equal wide horizontal strips, no gutters, no frames, no writing, no HUD. Original stylized low-poly retro exploration game called Signal Drift. Rust orange rover with a parabolic antenna explores a red salt desert. TOP HALF a dramatic overhead isometric gameplay view of a boxy six-wheel rover following tire tracks into a canyon past an isolated signal beacon with yellow pennants, chunky warm low-poly geometry, dark maroon shadows, late afternoon. BOTTOM HALF a first-person cockpit game screenshot showing orange dusty instrument panels and chunky analog gauges below the front window which frames a moonlit pale blue communications array among purple desert mountains. Two different player viewpoints, distinct from promotional art, composed over the whole respective strip.

</details>

