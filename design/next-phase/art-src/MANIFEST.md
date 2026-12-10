# The Reef artwork sources

All ten PNGs are exact 16:9 sources for the 4K master pass. The built-in image generator returned 1672×941 for each image. A centered crop removed four pixels from each side, two from the top and three from the bottom. Focal points are measured from the left and top edges of the saved PNG.

| Source PNG | Pixels | Used for | Focal point (x / y) | Crop guidance |
| --- | --- | --- | --- | --- |
| [hero-last-lantern.png](hero-last-lantern.png) | 1664×936 | Discover hero and sign-in background | 50% / 24% | Sapphire beacon above the gate. Keep the two wardens and the seals below it together in wide crops. |
| [card-glasswake.png](card-glasswake.png) | 1664×936 | Glasswake store card | 53% / 41% | Amber cockpit of the survey sub. |
| [card-cinder-relay.png](card-cinder-relay.png) | 1664×936 | Cinder Relay store card | 57% / 28% | Lit furnace in the salvage walker’s torso. |
| [card-last-lantern.png](card-last-lantern.png) | 1664×936 | The Last Lantern store card | 45% / 21% | Foreground warden’s amber eye. Keep the blue lens to its right visible in wider crops. |
| [empty-library.png](empty-library.png) | 1664×936 | Library with no games | 76% / 60% | Vacant berth between the brass cradle arms. Copy sits on the dark left. |
| [empty-search.png](empty-search.png) | 1664×936 | Search with no matches | 74% / 36% | Pickup at the center of the listening dish. The open canyon leaves room for copy on the left. |
| [scan-clean-backdrop.png](scan-clean-backdrop.png) | 1664×936 | Passed scan verdict | 74% / 46% | Center of the open sea-green lens. Verdict copy sits on the left. |
| [quarantine-backdrop.png](quarantine-backdrop.png) | 1664×936 | Quarantined build verdict | 79% / 48% | Red octagonal latch across the shutter seam. Verdict copy sits on the left. |
| [key-redeemed-backdrop.png](key-redeemed-backdrop.png) | 1664×936 | Tester key redemption receipt | 84% / 31% | Sapphire in the key’s bow. The shaft runs down and left toward the teeth. |
| [default-game-cover.png](default-game-cover.png) | 1664×936 | Fallback for a game with no cover art | 49% / 42% | Blue glass of the navigation lamp. Keep the brass gimbal around it. |

<details>
<summary>Source generation prompts</summary>

The source prompts share the direction below. For the revised hero, Last Lantern card and empty library, use the corresponding painting as the edit reference. Append the following anatomy and negative prompt to each of those three prompts, including the two animal removals.

Give each harbor seal a plump, torpedo-shaped body tapering to the rear, mottled grey fur and a smooth back without a dorsal fin. The head is short, rounded and dog-like, with whiskers, large dark eyes and no projecting snout. Short clawed front flippers rest at the sides. Paired rear flippers point backward. Negative prompt — no dorsal fin, no dolphin, no beak, no tail fluke.

One original, full-bleed cinematic game environment matte painting, stylized-concept. Render in landscape exactly 16:9 at your largest native widescreen resolution, ideally 3840×2160. Fill the entire canvas edge to edge. The Reef's material language: salt-worn iron bevels, basalt, painted silver rim highlights, sapphire glass, believable practical light, restrained warm brass or furnace accents. Fine painterly material detail and atmospheric depth, distinctive clean silhouettes. No lettering, numbers, titles, UI, logos, glyphs, border, letterbox bars, signature or watermark. All designs wholly original.

**hero-last-lantern**

Diver's-eye establishing view of a vast drowned citadel. A tall narrow ember-lit pointed gate between twin mechanical wolf statues built into its basalt buttresses. A brilliant small sapphire lens suspended in a broken annular bronze beacon crowns the arch. Center the beacon above the gate, with both complete wardens, including their paws, inside the middle 60% of the frame. Two small harbor seals cross the glowing arch in three-quarter view, the larger above and slightly left of the smaller. Rim light picks out the whiskers and paired rear flippers. Both outer wings fall back into dim ink-blue sea and faint violet silt for independent crops and text. Cold overhead rays, sparse pale branching coral, orange light molten behind salt-streaked windows. Monumental, welcoming, painterly.

**card-glasswake**

Glasswake store cover. A sleek pearl-silver survey sub, long and slender like a polished diving needle, small amber cockpit, sweeps nose-first toward lower right through a flooded glacier. Center the silhouette and keep entire craft visible. Jagged sapphire ice cliffs frame it, black chasms below, turquoise caustics over crystalline facets; a delicate curving trail of bubbles. Bright, agile, exploratory, readable at thumbnail size.

**card-cinder-relay**

Cinder Relay store cover. Low-angle portrait of a broad-shouldered weathered iron salvage walker, with huge articulated industrial arms and a single blazing amber furnace core in its torso, striding over a flooded basalt breakwater. Central silhouette against rust-red storm clouds and white hot foundry smoke; wet black rocks mirror orange light. Operational heavy equipment, no guns. Distinct and readable as a small cover.

**card-last-lantern**

The Last Lantern store cover: close low diver's-eye angle from just outside the citadel. Massive weathered mechanical wolf warden's angular silver muzzle in three-quarter profile dominates the left-center foreground; behind its profile, the broken bronze beacon and bright sapphire lens of an ember-lit gothic gate at right of center. Remove all three swimmers between the warden’s jaw and the gate. Fill the gap with open blue water, submerged rock and fine silt. Drowned volcanic basalt, coral, silver edges, navy water. Single graphic silhouette and bold blue-amber lights that read at thumbnail size. Dramatically closer than an establishing shot.

**empty-library**

Empty library backdrop. Quiet interior of an abyssal depot, camera level with a vacant tarnished brass mooring cradle on the right third. Two curved support ribs and thin sapphire guide strip indicate where a small vessel would rest. Remove the lone swimming silhouette from the frosted observation glass. Show only filtered blue light and water through the panes. Mostly dark and calm. Left half is broad, softly lit ink-blue wall and water, low texture and no bright detail for text overlay. Still, cared for, expectant.

**empty-search**

Empty search results backdrop. A silver acoustic listening dish on the right looks out over a branching dark undersea canyon seen from above. A single faint sapphire sounding ripple on the water reveals nothing. Dim, quiet negative space on left half for copy. Muted amber reflection in distance, soft blue silt. No grid, maps, targets or interface.

**scan-clean-backdrop**

Clean scan result backdrop, locked macro inside the drowned gatehouse. At the right of frame, a physical inspection instrument: twelve overlapping brushed gunmetal iris blades rest open around smooth uninterrupted sea-green glass. Crisp milled bevels, salt pits, one narrow cool highlight. Calm, orderly, credible machinery. Left half recedes into softly shaded navy metal for interface copy. Green only inside the lens. No checkmark or symbols.

**quarantine-backdrop**

Quarantine result backdrop. Same underwater gatehouse inspection housing, this time two heavy ribbed gunmetal shutters are firmly closed across a circular aperture. An unmarked red glass octagonal latch mechanically bridges their seam at right of center. Restrained ember-red light within glass, cold silver rim and dark tactile metal around it. Left half recedes into still navy shadow for verdict copy. Locked and quiet. No signs, alarm flash, skulls, insignia or markings.

**key-redeemed-backdrop**

Tester key redemption backdrop, fixed three-quarter macro. On the right side a distinctive physical brass key lies diagonally on dark blue slate within a heavy unmarked bronze indexing ring. A cut sapphire is mounted into the openwork bow; precise key teeth and worn high points catch one fine warm reflection. Left half of frame stays muted dark slate for the receipt. Original practical object with a restrained sense of arrival, no engraving or heraldry.

**default-game-cover**

Generic store cover for a game awaiting its own art. A faceted sapphire navigation lamp in a salt-worn brass gimbal rests on the edge of a dark basalt quay. Centered single physical subject, legible small, blue glow confined to the glass, a few soft distant underwater harbor lights, restrained silver edge light and dark teal depth. Quiet and inviting. No game-specific figures, wolves, insignia, letters or invented lettering.

</details>
