# The Reef — an illustrated marine field guide

A member opening Discover should feel like they have pulled a beautifully printed book off a friend's shelf. Cream stock carries the interface. Each game gets a color plate with its own world, credited to the team that made it. The Reef supplies the binding, the illustrations between games and the lettering on the spine. **The Reef** names the launcher. **The Pod** names the Discord community that can enter it.

Marine field guides give the platform room for spectacle and close inspection on the same page. A bathysphere can hang in a midnight-blue sea across a whole spread. Its version and creator can sit quietly in the margin. On an upload, swap the landscape for a brittle star on a cyanotype plate and give the actual engine report the other half of the spread. Reserve bioluminescence for small, living details. Keeping most of the page still makes the opening of a single oyster feel like an event.

## Identity and illustration

**Mark.** Five unequal sea-fan stems share a curved holdfast. Two fork once, leaving open gaps between the tips. Draw in one ink on a 42 × 36 grid. Use the full form at 28 px and above. At 16 px keep three stems and the curved base. Allow clear space equal to the height of the lowercase “e” on each side. The fan can be stamped in rust, cream or a single inherited text color.

**Wordmark and type.** Set “The Reef” in a closely spaced, mixed-case serif with a substantial capital R. Keep “The” on the same baseline. Use STIX Two Text with Georgia as the offline fallback for the wordmark, titles and italic specimen names. This replaces the condensed uppercase display face in the original system. Keep DM Sans for decisions and explanations, IBM Plex Mono for versions, limits and instrument labels. Local keyframes use installed fonts and system fallbacks. Body copy begins at 16 px, secondary labels at 12 px. A single italic word can carry a whole feature headline.

**Illustration recipe.** Start with a two- or three-value silhouette. Ink a family of curved hatches that follows the object's volume, then add a small band of reflected light and a fixed paper grain. Draw fan coral from branching strokes, brittle-star arms from tapering paths, shell ribs around a spiral, and distant fish as single marks. Use the same stroke family across plates while giving each game its own palette. The sign-in shell is apricot on violet. Tidal Archive uses a brass hull in green-blue water. Signal Drift uses a hot salt plain. Keep the bottom edge or outside margin available for a real creator or specimen credit.

**Layout.** A low masthead, a thin rule and a shared left margin bind the spreads. Put developer artwork ahead of marine decoration on Discover. Use tabular rows on plain stock for keys and scan findings. At phone widths put the sign-in action before its plate, stack scan evidence before the specimen and keep statuses written beside their checks. Give dense account and admin tools an illustration-free layout.

## Color and contrast

Keep the existing semantic token names. The olive canvas becomes deep ink, warm white becomes shell paper, and the lime action becomes fired coral. Light surfaces are the field guide's default. The dark palette serves art wells and the dark theme. Matching rows below give the foreground and its intended backing. Ratios use WCAG relative luminance, rounded to two decimal places. Aim for at least 4.5:1 for all meaningful text, including small captions. [WCAG guidance on text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

| Pair / token role | Dark foreground on background | Ratio | Light foreground on background | Ratio |
| --- | --- | ---: | --- | ---: |
| Primary text / canvas | `#FFF2D8` on `#101A35` | 15.51 | `#17273A` on `#F5EFDF` | 13.18 |
| Muted text / strongest neutral surface | `#B9C9C9` on `#283D50` | 6.54 | `#485967` on `#E1D9C7` | 5.16 |
| Primary action label / fill | `#232139` on `#FFAD90` | 8.63 | `#FFFAF0` on `#943F36` | 6.68 |
| Clean / clean surface | `#A8E3CC` on `#183D38` | 8.24 | `#215D4B` on `#D5EDDF` | 6.23 |
| Pending / pending surface | `#FFDA87` on `#423624` | 8.76 | `#694708` on `#F9E8BA` | 6.90 |
| Quarantined / quarantine surface | `#FFB3A6` on `#452C3A` | 7.32 | `#893631` on `#F9DBD1` | 6.10 |
| Information / info surface | `#AED6F4` on `#233951` | 7.73 | `#245671` on `#DCEAF0` | 6.45 |
| Control outline / strongest neutral surface | `#94AEB0` on `#283D50` | 4.77 | `#647480` on `#E1D9C7` | 3.44 |
| Focus ring / canvas | `#FFE38C` on `#101A35` | 13.61 | `#075B69` on `#F5EFDF` | 6.75 |

Surface tiers 1–3 are `#16233C`, `#21334A`, `#283D50` in dark and `#FFFAF0`, `#EBE4D3`, `#E1D9C7` in light. Hairline dividers may be quieter than control outlines. Set essential text over opaque ink or paper. Pair every verdict with a word and glyph. Keep the keyboard ring 3 px wide with a 3 px gap, switching its color inside dark wells.

## Motion score

Keep path art inline and animate small SVG groups with CSS transforms or opacity. CSS keyframes, a native progress element and a few state attributes cover these sequences. Functional updates come from actual auth, scan and redemption responses. The HTML studies simulate these locally. Let an explicit **Pause art** control freeze decorative motion. Respect system reduced motion from the first paint, including later changes to that preference.

| Animation | Trigger | Duration and easing | What moves | Reduced-motion frame |
| --- | --- | --- | --- | --- |
| **Turn the leaf** | A member enters a new section | 180 ms, cubic-bezier(.2,.7,.25,1), once | Incoming heading and first rule rise 4 px together. Browser focus moves to the new heading. | Render the final layout and move focus immediately. |
| **Cross-current** | Hover over a card link or action | 160 ms ease-out | The link arrow travels 3 px toward its destination. Cover and copy hold still. | Use a static underline or boundary change. |
| **Sounding line** | Featured plate or sign-in specimen is visible | 8 s ease-in-out, looping | Bathysphere drifts 4 px on its tether, or nautilus lifts 5 px. End pose meets the start. | Still plate. Pause art gives the same view. |
| **Survey sweep** | A required scan step is running | 2.6 s ease-in-out per pass | A translucent vertical band crosses the specimen. Only engine events advance the meter and row labels. | Remove the band. Keep the stage name, completed count and live announcements. |
| **Inspector’s seal** | A completed scan returns Clean | 420 ms ease-out, once | A check seal opens from 90% scale with 8° of rotation. The verdict appears immediately beside it. | Finished seal and “Clean” appear together. |
| **Close the case** | A build receives a quarantine verdict | 220 ms ease-out, once | A split shutter travels 6 px in from each edge of the specimen. A square stop stamp stays in view. Preserve the report and owner action. | Static stop stamp, written reason and locked downloads. |
| **Mother-of-pearl** | The server confirms redemption | 650 ms ease-out, once | One thin ring expands from the illustrated pearl and dissolves. The grant, limits and destination are legible throughout. | Show the receipt and check immediately. |
| **Tide pool** | A filter reaches zero results or a library first loads empty | 900 ms ease-in-out, once | Two anemone tips uncurl slightly beside the recovery action. Leave the button still. | Display the open tips and the same action. |
| **Developing plate** | Art starts loading | 200 ms ease-out after decode, once | A fixed-size ink silhouette dissolves into the completed plate. Silent on cached images. | Replace the silhouette in one frame. Preserve its dimensions. |

A completed scan still needs separate release promotion. A required engine error holds downloads and displays its own reason. Optional sandbox coverage gets a written “Not configured” row. A redemption animation follows a confirmed grant only. A failed or repeated redemption must leave the member with the service's actual result.

## Production prompts

Generate the art without lettering. Set labels, checks, keys and controls in the interface. Each prompt can be pasted into an image or video model; the single-frame prompts are also the poster fallback for the corresponding surface.

1. **Discover hero loop.** Wide 21:9, 8 seconds, seamless loop. Camera locked broadside at the edge of a drowned observatory. Hand-engraved brass bathysphere on a slender tether in the right third, tiny shoal over a green-blue dome at lower right, four-color marine field-guide print on ink-blue paper. Left 45% stays quiet and very dark for a title. The tether lifts and settles once. Fish follow a closed oval behind the dome. First and last frame coincide, exposure constant. **Negative prompt:** camera drift, text, logos, recognizable characters, game UI, cuts, light flashes, noisy particles.
2. **Member sign-in portrait.** Portrait 4:5, 8 seconds, seamless loop. Locked macro side view of a chambered nautilus, apricot shell, violet water, curved copperplate ribs, soft light from above left. Place the eye near the center and keep the tentacles inside the crop. A single slow breath lifts the mantle and relaxes it to its opening pose. **Negative prompt:** lettering, labels, brands, photoreal diver, threatening teeth, extra eyes, camera movement, flicker.
3. **Empty library.** Landscape 3:2, single still, duration 0 s. Locked overhead camera on a palm-size tide pool printed on warm ivory stock. One empty scallop impression beside a tiny two-tipped anemone; interrupted etched contours, rust and muted teal ink. Center the illustration with generous paper margin on every side. **Negative prompt:** text, arrows, logos, mascot, toys, dense scenery, gray shadow box, watermark.
4. **Empty search.** Landscape 3:2, 3 seconds, fixed orthographic camera. A small hermit crab examines an empty aperture in a discarded brass survey lens. It touches the rim once and settles. Limited navy and terracotta woodcut on cream paper; compact central vignette with clear edges. **Negative prompt:** sad faces, lettering, arrows, branded objects, camera zoom, crawling off frame, flicker.
5. **Scan passed.** Square 1:1, 2 seconds, locked overhead camera. A brittle star in mint ink rests on a deep-blue cyanotype plate. A thin ring of pale light develops outward once and reveals fine ribs in its five tapering arms; final pose holds for the last second. Leave the lower right free for a real verdict stamp. **Negative prompt:** checkmarks, words, security shields, confetti, explosive light, strobe, logos, moving camera.
6. **Quarantined build.** Landscape 3:2, 2 seconds, locked top-down camera. Same brittle-star cyanotype and scale. Two muted coral paper shutters slip a short distance over the specimen margins, stop, and hold. Keep the center recognizable, ink density constant, edges matte. **Negative prompt:** hazard words, skulls, sirens, flashing red, smashed glass, gore, real brands, simulated computer UI.
7. **Key redeemed.** Landscape 4:3, 3 seconds, locked three-quarter view. A small oyster in peach and slate-blue engraving opens just enough to reveal one warm cream pearl. One mother-of-pearl ripple travels across the inner shell and vanishes; hold open. Keep the subject centered for a ticket illustration. **Negative prompt:** treasure chest, coins, loot-box effects, lettering, jewelry branding, crowd, confetti, specular flashes.
8. **Still cover for the hero.** Wide 21:9, single still, duration 0 s. Locked broadside camera, match the opening pose of the hero loop. Center the brass bathysphere at 72% of frame width and 43% of height. Dark upper left, submerged observatory in the lower right distance, a few warm fish against petrol-blue engraved water, fine fixed paper grain. **Negative prompt:** title, address, logos, existing game imagery, divers, HUD, border, vignetting that hides the hull.

## Open the studies

| File | Interaction to try |
| --- | --- |
| [Discover](keyframes/01-discover.html) | Filter by team, genre or AI contribution, recover from an empty result and open a game summary. |
| [Member sign-in](keyframes/02-sign-in.html) | Open the sample account chooser. Try the non-member, then River and enter Discover. |
| [Build inspection](keyframes/03-scan.html) | Watch scanning reach Clean, then select quarantine or an unavailable required engine. Each outcome changes the checks and distribution state. |
| [Playtest invitation](keyframes/04-key.html) | Read the terms, redeem the sample key and inspect the resulting access receipt. Replay restores the invitation. |

All four files open directly from disk and include their artwork. The proposed palette covers both themes. The studies demonstrate the cream shell with dark art wells. Their sample accounts, build versions and grant receipts reset on reload.
