# The Reef · The Last Lantern

## Concept

The Reef is a citadel built into a drowned volcanic shelf. Its wolf wardens keep a furnace burning beneath a sapphire signal lens, and a pair of small harbor seals swimming through the gate makes the scale legible. For a members-only launcher, that makes the most important moment in the picture a homecoming.

## Art direction

Start with the concentrated silver highlight and blue rim of *Sentinel Rise*. Give the light a physical source. At the gate it comes from a lens, in the scanner from an inspection lamp, and on a tester key from a piece of cut glass. Carry the scale and soot of *Diesel and Iron* and *Conflict and Chaos* into the buttresses. The three *Sentinel Rise* frames add a quieter cue. Keep one small subject readable against all that machinery.

DotPockett’s seals and opposing hot and cold light inform the passage through the gate. Give each harbor seal a plump, torpedo-shaped body tapering to the rear, mottled grey fur and a smooth back without a dorsal fin. The head is short, rounded and dog-like, with whiskers, large dark eyes and no projecting snout. Short clawed front flippers rest at the sides. Paired rear flippers point backward. The thin luminous circle in Silas Frostrunner’s character card becomes a scale around the inspection lens. KiNi’s dark metal bevels inform the deep facets on the gateposts. The figures, heraldry, architecture and lettering in the keyframes are original compositions.

- **Discover** looks across the trench toward the central gate, with the beacon and both wardens inside the middle 60% of the source frame. Keep the signal lens, the furnace throat and the approaching harbor seals visible together, with enough rim light to distinguish their rounded backs and trailing flippers. Only the left bank carries type. Below 650px, move the copy onto a solid plate below the picture.
- **Sign-in** crops the same gate poster closer around the beacon. A single sapphire action sits on the quiet side of the image. The prototype opens a local explanation of the Discord handoff and lets the viewer enter as a sample member.
- **Scan** brings the viewer inside the gatehouse. Twelve metal leaves surround an inspection lens. A passed check seats a green lens and check mark. Quarantine seats a red stop mark, names the finding in the details and locks the build.
- **Key redeemed** shows a physical brass tester key. The adjacent receipt says which game the key grants, the role, the daily allowance and the end of access. The art can disappear and the receipt still works.

## Art specs

Compose every raster still and motion plate at exactly 16:9. Production masters must be at least 3840×2160. Keep the lossless PNG generator sources in [art-src](art-src/MANIFEST.md) for upscaling. Preserve their framing when preparing the masters.

Serve WebP and AVIF stills at 3840×2160, 1920×1080, 1280×720 and 640×360. Use the focal points in the manifest for responsive crops. The shared Discover and sign-in poster keeps the beacon and gate within the central 60% so either side can accommodate copy.

## Palette and contrast

The CSS names follow the existing token contract. Ratios below use opaque sRGB and WCAG relative luminance, rounded to two decimals. For shared foregrounds, surface 3 is the lightest allowed ordinary background and gives the lowest ratio. Normal text requires 4.5:1. Control boundaries and focus indicators require 3:1 against their adjoining colours.

| Role | CSS token | Hex | Measured pairing |
| --- | --- | --- | --- |
| Canvas | `--bg` | `#090E17` | Text on canvas 17.50:1 |
| Inset plate | `--surface-1` | `#101925` | Text 16.01:1 |
| Raised control | `--surface-2` | `#182434` | Text 14.19:1 |
| Highest surface | `--surface-3` | `#223246` | Text 11.79:1 |
| Body text | `--text` | `#EEF4FF` | 11.79:1 on surface 3 |
| Secondary text | `--text-muted` | `#B5C3D4` | 7.27:1 on surface 3 |
| Action and hover | `--accent`, `--accent-hover` | `#8CCAFF`, `#B1DCFF` | Accent as link text 7.45:1 on surface 3 |
| Action label | `--on-accent` | `#091727` | 10.32:1 on accent, 12.51:1 on hover |
| Keyboard focus | `--focus` | `#FFD598` | 9.44:1 on surface 3. Use a 3px dark gap around light controls |
| Structural divider | `--border` | `#33475E` | 1.37:1 on surface 3. Decorative hairlines only |
| Control outline | `--border-control` | `#7188A1` | 3.56:1 on surface 3 |
| Art caption and backplate | `--on-art`, `--scrim` | `#F3F7FF`, `#090E17` | 18.00:1 on the solid scrim |

| Written state and icon | Foreground / background tokens | Hex pair | Contrast |
| --- | --- | --- | --- |
| Clean · check in circle | `--scan-clean[-bg]` → `--success[-bg]` | `#96E7C8` / `#14322D` | 9.56:1 |
| Scan in progress · clock | `--scan-pending[-bg]` → `--warning[-bg]` | `#FFD299` / `#392B20` | 9.69:1 |
| Quarantined · octagonal stop | `--scan-quarantined[-bg]` → `--danger[-bg]` | `#FFB2AE` / `#422731` | 7.81:1 |
| Tester access · key | `--info`, `--info-bg` | `#AAD7FF` / `#172E47` | 9.14:1 |

Keep the blue action fill opaque. Ember orange belongs in furnace windows and on brass, with a pale amber reserved for the written pending verdict. Each status has an opaque backplate. A luminous edge, a particle or a change of colour alone never communicates a verdict.

## Type and emblem

**Cinzel 600** gives titles flared capitals and the proportions of a Roman inscription. Set the featured game title on two tight lines. **Inter 400–700** carries descriptions and actions. **IBM Plex Mono 500** carries build numbers, limits and instrument labels. The keyframes embed Latin font subsets and their SIL Open Font Licenses for offline viewing.

A narrow reversal in the middle of the silver gradient makes the letter look cut into two planes. Keep the darkest face at `#B4C6D9` or lighter, which gives 7.45:1 on surface 3. Use a hard one-pixel shadow for depth and a single diffuse blue rim. Apply the rim to a display title once. Small labels keep a flat fill.

```css
.silver {
  color: #e6f1ff;
  text-shadow: 0 1px 0 #091323;
}
@supports (background-clip: text) {
  .silver {
    background: linear-gradient(175deg, #fff 12%, #ecf6ff 35%, #b4c6d9 49%,
      #e3f3ff 51%, #c4d3e2 78%, #f8f3e9 93%);
    background-clip: text;
    color: transparent;
    text-shadow: none;
    filter: drop-shadow(0 1px 0 #091323) drop-shadow(0 0 7px #417cbb55);
  }
}
@media (forced-colors: active) {
  .silver { background: none; color: CanvasText; filter: none; text-shadow: none; }
}
```

**The gate seal.** Two broken silver piers cup a single seal swimming upward toward a diamond beacon. A small blue chevron below the belly describes its wake. The open sides read as a passage through the reef, and the upward tilt separates the rounded head from the shoulders at header size. Keep the back smooth and show the paired rear flippers in silhouette. Draw the bevel into the SVG fill and leave the eye as a single cutout. The masthead supplies the accessible name alongside the decorative SVG.

## Motion

| Animation | Trigger | Duration and easing | What moves | Reduced motion |
| --- | --- | --- | --- | --- |
| Gate arrival | Enter a page | 360ms, cubic-bezier(.2,.7,.25,1), once | Main panel rises 6px while fading in | Final panel visible immediately |
| Edge light | Hover a primary action | 180ms, ease-out | The border brightens and its exterior rim softens | Instant border change. Keyboard focus is immediate in both modes |
| Inspection sweep | Scan pending | 1.6s each way, ease-in-out | A horizontal sapphire line traverses the lens, contained within the instrument | Still lens, written stage and progress remain |
| Lens seated | Clean verdict arrives | 480ms, ease-out, once | The green lens settles from 92% to full size around a check mark | Static check and “Clean · Scan passed” |
| Lock seated | Quarantine verdict arrives | 240ms, ease-out, once | Red glass settles 3px into its socket, exposing the stop mark | Static stop mark and “Quarantined” |
| Key indexed | Successful redemption | 750ms, cubic-bezier(.2,.7,.25,1), once | Brass registration marks turn 24 degrees to meet the key | Key and receipt visible in final position |
| Sounding return | Empty library or empty search resolves | 1.8s, ease-out, once | One low-intensity ring expands 12px from an empty berth or sonar point | Still berth or sonar point, plus the empty-state action |
| Check advance | A scan stage completes | One discrete step, steps(1,end) | Native progress advances by one check. The keyframe simulates five checks at 1.1s intervals | The same count and stage update without interpolation |
| Furnace drift | Art enters the view | 12s per direction, ease-in-out, staggered | Up to eight 2px cinders drift 9px sideways and 14px upward inside the art | Fixed still, zero particle motion |

**Pause art** freezes decorative animation on every screen and remembers the choice for the session where browser storage is available. With reduced motion enabled, the control reads **Art paused**. Status updates and working controls remain active in either mode. Use CSS transforms and SVG paths for the instruments. Render loop posters on first paint. In production, start or stop a background video with the same art control.

## Runway / Seedance prompts

Use the picture as an environment plate. Render all titles, icons, counters, and verdicts in the UI. Match the first and last frame for loops. Keep the lens flare within the art and preserve a detailed, usable still frame throughout.

| Asset | Format, duration and camera | Generation prompt | Negative prompt |
| --- | --- | --- | --- |
| Discover hero loop | 16:9 · 4K (3840×2160) · 8s seamless · locked wide camera at a diver’s eye level | A drowned basalt shelf carries a colossal silver gate and two worn mechanical wolf buttresses within the central 60%. A small sapphire lens crowns the arch above an ember furnace. Two distant harbor seals circle behind the buttress and return to their starting positions. Give each harbor seal a plump, torpedo-shaped body tapering to the rear, mottled grey fur and a smooth back without a dorsal fin. The head is short, rounded and dog-like, with whiskers, large dark eyes and no projecting snout. Short clawed front flippers rest at the sides. Paired rear flippers point backward. Fine blue silt turns in a slow eddy. Let both outer wings fall into quiet shadow. Original cinematic game environment, no text. | No text, lettering, logo, camera cuts, exposure pumping, large foreground animals or flares on the left. no dorsal fin, no dolphin, no beak, no tail fluke. |
| Discord sign-in loop | 16:9 · 4K (3840×2160) · 8s seamless · fixed low camera just outside the gate | View past a salt-crusted jamb from the left. A bank of sapphire windows and a warm relief of a wolf’s paw make the near wall feel inhabited. One narrow shaft of furnace light breathes behind glass. The right two fifths fall into steady ink-blue shadow for the sign-in panel. No text. | No text, Discord mark, HUD, moving door, sudden ignition, bright detail on the right or camera drift. |
| Empty library | 16:9 · 4K (3840×2160) · 6s loop · locked, level medium shot | An empty mooring cradle of tarnished brass waits inside a quiet abyssal depot. A thin strip of blue guides the eye to the space where a vessel would dock. Soft blue light filters through empty frosted glass. Buoyant sediment returns to the starting frame. No text. | No text, inventory icons, abandoned wreckage, warning red, crowded shelving, animal silhouettes or flashing beacons. no dorsal fin, no dolphin, no beak, no tail fluke. |
| Empty search | 16:9 · 4K (3840×2160) · 5s loop · fixed overhead camera | A silver listening dish looks down into a dark branching undersea canyon. A thin sapphire sounding ring dissipates over unbroken water. One muted furnace reflection gives the image depth. Hold the dish and framing steady. No text. | No text, search box, numeric grid labels, targets, creature reveals, strobe or hard white sonar flash. |
| Scan passed | 16:9 · 4K (3840×2160) · 3s one-shot with 1s end hold · locked macro | Twelve machined iris leaves seat around a sea-green lens. A cool reflection travels once along its rim and reveals smooth uninterrupted glass. Brushed metal, salt pits, believable contact shadows. No text. | No text, green floodlight, drawn check marks, HUD, confetti or looping celebration. |
| Quarantined | 16:9 · 4K (3840×2160) · 3s one-shot with 1s end hold · locked head-on macro | Two ribbed gunmetal shutters close over the inspection lamp. An ember-red octagonal latch settles firmly into the center. The housing stays cold and still around it. No text. | No text, warning lettering, skulls, biological imagery, siren, shaking camera, explosions or flashing red. |
| Key redeemed | 16:9 · 4K (3840×2160) · 4s one-shot with 1.5s end hold · fixed three-quarter close-up | An original brass tester key with a sapphire bow rests against an indexing ring on blue slate. The ring turns one notch and stops. A fine warm reflection traces the key teeth as the pod’s gate opens out of focus far behind. No text. | No text, serial numbers, borrowed crests, loot piles, coins, lens flare across the frame or confetti. |
| Still hero poster | 16:9 · 4K (3840×2160) · one frame, 0s · low wide view with a 28mm-equivalent lens | A drowned gunmetal fortress set into a volcanic reef. Within the central 60%, two worn mechanical wolf wardens flank a tall ember-lit gate beneath a broken bronze ring and sapphire lens. Two small harbor seals cross the doorway in three-quarter view. Give each harbor seal a plump, torpedo-shaped body tapering to the rear, mottled grey fur and a smooth back without a dorsal fin. The head is short, rounded and dog-like, with whiskers, large dark eyes and no projecting snout. Short clawed front flippers rest at the sides. Paired rear flippers point backward. Silver rim light picks out rivets and pale branching coral. Layer dim violet silt into the outer thirds. Original painterly cinematic matte art, no text. | No text, typography, sword through shield, borrowed insignia, watermarks, featureless crushed blacks or blown highlights. no dorsal fin, no dolphin, no beak, no tail fluke. |

### Artwork embedded in the keyframes

The built-in image generator produced the gate and both shelf covers. The HTML embeds compressed copies. The following still prompts adapt the original embedded artwork for production masters.

**The Last Lantern.** Create one wide landscape cinematic dark fantasy game environment painting, no text. A drowned fortress called the Last Lantern seen from a diver's eye level beneath a black ocean. Compose a towering buttressed gate of worn silver gunmetal and dark volcanic reef within the central 60% of the frame. Its focal point is a brilliant small sapphire lens in a broken annular bronze beacon, high in the citadel above a narrow vertical gothic arch, with two monumental worn mechanical wolf wardens built into its cliff gateposts. Clustered furnace-orange windows and embers behind thick glass, a pair of small harbor seals swimming past the doorway to give the fort immense scale. Give each harbor seal a plump, torpedo-shaped body tapering to the rear, mottled grey fur and a smooth back without a dorsal fin. The head is short, rounded and dog-like, with whiskers, large dark eyes and no projecting snout. Short clawed front flippers rest at the sides. Paired rear flippers point backward. Black basalt and pale branching coral at the foot, suspended silt, faint violet water, cold shafts of blue skimming across ridges, silver rim highlights and orange furnace haze. The outer wings recede in dark ocean fog around the sharply resolved gate. Physical painterly metal, moody realistic high-budget game key art, dramatic light and shadow. Original architecture and silhouettes. No typography, HUD, watermark, signage, swords, logos or characters from existing media. Negative prompt — no dorsal fin, no dolphin, no beak, no tail fluke. Wide 16:9 landscape, 4K (3840×2160).

**Glasswake.** Original game key art, wide landscape 16:9, 4K (3840×2160), no text. Glasswake: a slender streamlined survey sub of polished pearl silver, with a tiny warm cockpit, banks diagonally through a flooded ice canyon. Monumental translucent shards of sapphire ice, black trenches and pale turquoise caustics; luminous cracked planes and tracer bubbles, cinematic science fantasy environmental oil painting, beautifully resolved, glowing edge detail. Sub is a distinct silhouette around image center. No title, letters, UI, logos or watermark.

**Cinder Relay.** Original game key art in wide landscape 16:9, 4K (3840×2160), no text. Cinder Relay: broad-shouldered hulking weathered iron salvage walker carrying a single amber furnace core across an immense basalt breakwater; dramatic low angle, its whole silhouette centered against rust red storm clouds and white-hot foundry smoke, lava reflections across rainwashed rocks, cables, ash. Industrial fantasy high-budget cinematic matte painting; layered depth, painterly material detail, steel and fire, atmospheric moody color. No guns, no logos, no text, UI or watermark.

