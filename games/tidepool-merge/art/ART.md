# Tidepool Merge art

Tiers progress from a small ochre grain (`#dab475`) to a low slate pebble (`#81969f`), pink fan (`#efa999`), lilac spire (`#bea5de`), ivory sphere (`#eeeee4`), jade shard (`#66b3a6`), brass gear (`#d2ab65`), blue steel compass (`#293e58`), amber lamp (`#ff9c4d`) and tall sapphire beacon (`#4389ea`). The wet sand uses muted `#566e70`, with outlines in `#102130`.

## Paintings

The built-in image generator produced the widescreen paintings. A centered, lossless pixel crop gives each master an exact 16:9 canvas. All painting anchors are measured from the top left. Each image is a single static frame.

| PNG | Intended display (px) | Anchor (x, y) | Composition and use |
| --- | --- | --- | --- |
| [cover.png](painted/cover.png) | 640 × 360 | 65%, 50% | Great Lantern with smaller tidepool finds. |
| [board-backdrop.png](painted/board-backdrop.png) | 1280 × 720 | 50%, 50% | Center the board in the open basin. A centered portrait crop preserves clear water. |

## Runtime derivatives

The game integration also supplies these WebP versions of the paintings. They use the same palette and framing as their PNG masters.

| WebP | Intended display (px) | Anchor (x, y) | Animation |
| --- | --- | --- | --- |
| [board-backdrop.webp](web/board-backdrop.webp) | 1280 × 720 | 50%, 50% | Single static frame |

## Sprites

Anchors use SVG viewBox units measured from the top left. Scale the anchor with the image. Numbered animation frames play in the listed order and loop unless marked once. Static sprites have no frame timer.

| SVG | Display (px) | Anchor (x, y) | Frame and duration | Use |
| --- | --- | --- | --- | --- |
| [tier-01-sand.svg](sprites/tier-01-sand.svg) | 128 × 128 | 64, 64 | Static | One angular ochre grain, small footprint |
| [tier-02-pebble.svg](sprites/tier-02-pebble.svg) | 128 × 128 | 64, 64 | Static | Low kidney-shaped slate pebble |
| [tier-03-cockle-shell.svg](sprites/tier-03-cockle-shell.svg) | 128 × 128 | 64, 64 | Static | Scalloped coral-pink fan, radiating ribs |
| [tier-04-spiral-shell.svg](sprites/tier-04-spiral-shell.svg) | 128 × 128 | 64, 64 | Static | Lilac conch, curling belly and diagonal spire |
| [tier-05-pearl.svg](sprites/tier-05-pearl.svg) | 128 × 128 | 64, 64 | Static | Ivory sphere, smooth circular silhouette |
| [tier-06-sea-glass.svg](sprites/tier-06-sea-glass.svg) | 128 × 128 | 64, 64 | Static | Jade shard with clipped corners, slanted facets |
| [tier-07-brass-gear.svg](sprites/tier-07-brass-gear.svg) | 128 × 128 | 64, 64 | Static | Eight blunt brass teeth surrounding a punched bore |
| [tier-08-compass.svg](sprites/tier-08-compass.svg) | 128 × 128 | 64, 64 | Static | Steel-blue four-point housing and diagonal needle |
| [tier-09-small-lantern.svg](sprites/tier-09-small-lantern.svg) | 128 × 128 | 64, 64 | Static | Honey-orange single chamber and open carrying bail |
| [tier-10-great-lantern.svg](sprites/tier-10-great-lantern.svg) | 128 × 128 | 64, 64 | Static | Tall beacon with flared crown, paired sapphire windows and stepped plinth |
| [tile-slot.svg](sprites/tile-slot.svg) | 128 × 128 | 64, 64 | Static | Inset wet sand cell |
| [barnacle-rock-intact.svg](sprites/barnacle-rock-intact.svg) | 128 × 128 | 64, 64 | Static | Fixed basalt blocker |
| [barnacle-rock-cracked.svg](sprites/barnacle-rock-cracked.svg) | 128 × 128 | 64, 64 | Static | Deep pale-edged fracture after the first adjacent merge |
| [crab-walk-1.svg](sprites/crab-walk-1.svg) | 72 × 72 | 64, 64 | 1/4 · 110 ms | Top-down, travels sideways |
| [crab-walk-2.svg](sprites/crab-walk-2.svg) | 72 × 72 | 64, 64 | 2/4 · 110 ms | Top-down, travels sideways |
| [crab-walk-3.svg](sprites/crab-walk-3.svg) | 72 × 72 | 64, 64 | 3/4 · 110 ms | Top-down, travels sideways |
| [crab-walk-4.svg](sprites/crab-walk-4.svg) | 72 × 72 | 64, 64 | 4/4 · 110 ms | Top-down, travels sideways |
| [tide-wave.svg](sprites/tide-wave.svg) | 48 × 48 | 64, 64 | Static | Arrow points right. Rotate in quarter turns to announce tide direction |
| [merge-splash.svg](sprites/merge-splash.svg) | 32–64 square | 64, 64 | Static | Center on merge. Scale from 32 to 64 px over 180 ms |
| [undo-shell.svg](sprites/undo-shell.svg) | 48 × 48 | 64, 64 | Static | Undo power, curling shell with inset return arrow |

<details>
<summary>Painting prompts</summary>

One original, full-bleed stylized-concept game matte painting. Landscape 16:9, largest native widescreen resolution available, ideally 3840x2160. The Reef house art: fine expressive painted edges, salt-worn iron and basalt, narrow painted silver rims, sapphire glass, restrained brass and ember accents. Strong designed shapes, subtle atmospheric depth, credible lighting. Entire image is unlettered. No typography, text, logos, UI, map symbols, numbers, border, signature or watermark.

**cover**

Top-down close view of a tiny intertidal basalt pool at dusk. The Great Lantern, an intricate tidewashed miniature navigation beacon with a broad flared brass crown, two sapphire windows stacked in a warm gilded cage, lies at a diagonal in shallow sea-green water. A cockle shell, jade sea glass, a white pearl and a small rust-orange shore crab lead the eye around the beacon in a loose spiral; the lantern is by far the clearest silhouette. Worn slate edges, glancing tidal foam and long dappled caustics. Tactile treasure in a wild tidepool. No cells, board, graphics, or text.

**board-backdrop**

Strict orthographic overhead of a wide natural intertidal basalt basin, looking directly down through a very shallow layer of clear green-blue water to dark slate sand. Broad quiet uninterrupted center, even in a vertical portrait crop, to sit under a 5-by-5 board. All rocks, delicate barnacles, swaying bladderwrack, a little lace of seafoam and creams of light cluster at the outer edges. Restrained mid-dark, misty and seaworn. No grid, tiles, cells, collectible objects, crabs, lanterns, horizon or UI.

</details>

## Design notes from GPT

The two lanterns need to read apart on a phone. The small lantern has an open handle and one amber chamber. The Great Lantern fills more of the cell with a flared crown and two blue windows. Keep the early pieces at their authored scale so the grain’s small size remains a cue.

