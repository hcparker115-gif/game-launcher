# Lantern Dive art

Pip faces right in side elevation. His head and lantern stay registered to the same coordinates through every stroke. Fur grades from `#d9e0d6` to `#415265`. The light uses `#fffad0` and `#ff8a3d`. Pearls use sapphire `#3d7bff` and silver `#d6e6e5`. The wreck and basalt shadows use `#202c39`, jellyfish use `#bea5de`, and the lure has a `#ff4d5e` halo.

## Paintings

The built-in image generator produced the widescreen paintings. A centered, lossless pixel crop gives each master an exact 16:9 canvas. All painting anchors are measured from the top left. Each image is a single static frame.

| PNG | Intended display (px) | Anchor (x, y) | Composition and use |
| --- | --- | --- | --- |
| [cover.png](painted/cover.png) | 640 × 360 | 72%, 46% | Store crop, keep the eye and lantern in frame. |
| [title.png](painted/title.png) | 1280 × 720 | 81%, 39% | Opening screen, live type on the left. |
| [zone-kelp-shelf.png](painted/zone-kelp-shelf.png) | 1280 × 720 | 50%, 50% | 250 m zone cycle, first. Green shelf, portrait center crop. |
| [zone-wreck-field.png](painted/zone-wreck-field.png) | 1280 × 720 | 50%, 50% | Second zone. Broken hulls flank the channel. |
| [zone-lantern-ruins.png](painted/zone-lantern-ruins.png) | 1280 × 720 | 50%, 50% | Third zone. Brass lens housing toward the right. |
| [zone-abyss.png](painted/zone-abyss.png) | 1280 × 720 | 50%, 50% | Fourth zone. Violet fan colonies surround the darkest channel. |

## Runtime derivatives

The game integration also supplies these WebP versions of the paintings. They use the same palette and framing as their PNG masters.

| WebP | Intended display (px) | Anchor (x, y) | Animation |
| --- | --- | --- | --- |
| [title.webp](web/title.webp) | 1280 × 720 | 81%, 39% | Single static frame |
| [zone-kelp-shelf.webp](web/zone-kelp-shelf.webp) | 1280 × 720 | 50%, 50% | Single static frame |
| [zone-wreck-field.webp](web/zone-wreck-field.webp) | 1280 × 720 | 50%, 50% | Single static frame |
| [zone-lantern-ruins.webp](web/zone-lantern-ruins.webp) | 1280 × 720 | 50%, 50% | Single static frame |
| [zone-abyss.webp](web/zone-abyss.webp) | 1280 × 720 | 50%, 50% | Single static frame |

## Sprites

Anchors use SVG viewBox units measured from the top left. Scale the anchor with the image. Numbered animation frames play in the listed order and loop unless marked once. Static sprites have no frame timer.

| SVG | Display (px) | Anchor (x, y) | Frame and duration | Use |
| --- | --- | --- | --- | --- |
| [pip-swim-1.svg](sprites/pip-swim-1.svg) | 96 × 64 | 72, 48 | 1/4 · 105 ms | Pip, facing right |
| [pip-swim-2.svg](sprites/pip-swim-2.svg) | 96 × 64 | 72, 48 | 2/4 · 105 ms | Pip, facing right |
| [pip-swim-3.svg](sprites/pip-swim-3.svg) | 96 × 64 | 72, 48 | 3/4 · 105 ms | Pip, facing right |
| [pip-swim-4.svg](sprites/pip-swim-4.svg) | 96 × 64 | 72, 48 | 4/4 · 105 ms | Pip, facing right |
| [pip-sink-1.svg](sprites/pip-sink-1.svg) | 96 × 64 | 72, 48 | 1/2 · 280 ms | Pip, facing right |
| [pip-sink-2.svg](sprites/pip-sink-2.svg) | 96 × 64 | 72, 48 | 2/2 · 280 ms | Pip, facing right |
| [pip-hurt-1.svg](sprites/pip-hurt-1.svg) | 96 × 64 | 72, 48 | 1/1 · 180 ms once | Pip, facing right |
| [glow-pearl.svg](sprites/glow-pearl.svg) | 32 × 32 | 32, 32 | Static | Collectible center |
| [angler-lure.svg](sprites/angler-lure.svg) | 48 × 64 | 14, 92 | Static | Root of the stalk |
| [jellyfish-1.svg](sprites/jellyfish-1.svg) | 48 × 57 | 32, 28 | 1/3 · 160 ms | Bell center |
| [jellyfish-2.svg](sprites/jellyfish-2.svg) | 48 × 57 | 32, 28 | 2/3 · 105 ms | Bell center |
| [jellyfish-3.svg](sprites/jellyfish-3.svg) | 48 × 57 | 32, 28 | 3/3 · 190 ms | Bell center |
| [spire-bottom.svg](sprites/spire-bottom.svg) | 64 × 96 | 32, 96 | Static | Floor spike |
| [spire-top.svg](sprites/spire-top.svg) | 64 × 96 | 32, 0 | Static | Ceiling spike |
| [spire-edge.svg](sprites/spire-edge.svg) | 32 × 64 | 0, 32 | Static | Vertical left wall, mirror for right |
| [wreck-beam.svg](sprites/wreck-beam.svg) | 128 × 32 | 64, 16 | Static | Length runs left to right |
| [chain-link.svg](sprites/chain-link.svg) | 16 × 24 | 16, 6 | Static | Upper joint, repeat at 17 px pitch |
| [current-stream.svg](sprites/current-stream.svg) | 100 × 36 | 50, 18 | Static | Direction right, mirror for left |

<details>
<summary>Painting prompts</summary>

One original, full-bleed stylized-concept game matte painting. Landscape 16:9, largest native widescreen resolution available, ideally 3840x2160. The Reef house art: fine expressive painted edges, salt-worn iron and basalt, narrow painted silver rims, sapphire glass, restrained brass and ember accents. Strong designed shapes, subtle atmospheric depth, credible lighting. Entire image is unlettered. No typography, text, logos, UI, map symbols, numbers, border, signature or watermark.

**cover**

A fearless young harbor seal descending nose-first toward the right, swimming in close side profile in the middle of the frame, a tiny brass cage lantern held by its bail in its mouth. Plump torpedo body, silver-grey mottled fur, uninterrupted round back, absolutely no dorsal fin, rounded dog-like head with whiskers, big dark eyes, two short front flippers and paired rear flippers tapering backward. The lantern casts an amber pool below its chin, warming the whiskers. A descending canyon of giant teal kelp and blue-black basalt drops into deep ultramarine. Strong cropping-safe subject and dramatic diagonal composition readable as a store thumbnail. No other animals.

**title**

Wide side-on opening scene for a harbor seal diving arcade. On the right third a small young plump mottled grey harbor seal with a continuous smooth back, no dorsal fin, rounded dog-like head, dark eyes, whiskers, short front and paired rear flippers, swims rightward carrying a glowing small brass cage lantern by its handle in its mouth. Far below is a flooded shaft with a sunken arch. The pocket of warm lantern light catches one edge of the arch. The entire left half is quiet blue-black water to take a live title. No writing.

**zone-kelp-shelf**

Side-view endless-diver far-parallax environment only. Cold jade kelp shelf with long distant ribbons of feathered kelp softly turning, old basalt terraces visible at outer edges, faint high filtered sunlight. Quiet low-contrast middle with soft green silhouettes visible in a center portrait crop. No bottom horizon, isolated glowing points, animals, foreground hazards or interface. Similar blue-green haze at upper and lower edges for scrolling.

**zone-wreck-field**

Side-view far-parallax environment of a deep wreck field. Broken wooden hull ribs and iron ship frames leaning diagonally in hazy distance, dull copper oxidation and indigo water. One side carries the strongest hull shape, ghostly second hull just off the center. Soft open midwater across the play area for vertical portrait crops. No animals, isolated bright points, foreground hazards, bubbles or interface. Dark blue haze fades at both vertical edges.

**zone-lantern-ruins**

Side-view far-parallax of a drowned lantern-keepers' sanctuary. Receding basalt window arches, immense empty circular brass lens housings, a few long diluted amber shafts in dusty sapphire water. Objects softened by distance and visible in a portrait center crop. Quiet middle water, no foreground, characters, isolated collectible-shaped lights or lettering. Top and bottom dissolve into deep sea blue.

**zone-abyss**

Side-view far-parallax environment of the hadal abyss. Enormous distant bioluminescent fan colonies like delicate violet and electric-blue lace hugging walls of obsidian. Weak lateral streaks of turquoise in almost black ink-blue depths, only a subdued ghostly coral silhouette visible in a portrait center crop. Restrained low contrast so a lantern and pearl sprites can dominate. No animals, floating glints, foreground obstacles or horizon. Near-black upper and lower margins.

</details>

## Design notes from GPT

The lure’s bent stalk gives players a second tell when the red tint is hard to distinguish. Keep the stalk visible near the edge of Pip’s lantern. For continuous vertical scrolling, mirror alternate background strips or crossfade the edges. The painted scene has a distinct upper and lower edge.

