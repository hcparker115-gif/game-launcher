# Reef Wardens art

All units are drawn from above. Moving units face right at zero rotation. Needle Coral uses sapphire `#4389ea`, Brain Coral salmon `#efa999`, Fan Coral jade `#428b89`, and Lantern Polyp amber `#ffda83`. Friendly highlights use silver `#d6e6e5`. Rust armor uses `#b46549`, oil skin `#5d608d`, and water lanes `#327583`. The lane tiles share a 40 px opening centered on each connecting edge.

## Paintings

The built-in image generator produced the widescreen paintings. A centered, lossless pixel crop gives each master an exact 16:9 canvas. All painting anchors are measured from the top left. Each image is a single static frame.

| PNG | Intended display (px) | Anchor (x, y) | Composition and use |
| --- | --- | --- | --- |
| [cover.png](painted/cover.png) | 640 × 360 | 52%, 52% | The diagonal gap between the Heart Coral and Dredge Maw. |
| [map-kelp-gate.png](painted/map-kelp-gate.png) | 1280 × 720 | 50%, 50% | Turquoise basin with kelp along the perimeter. |
| [map-wreck-yard.png](painted/map-wreck-yard.png) | 1280 × 720 | 50%, 50% | A dark seabed framed by hull ribs and a salvaged anchor. |
| [map-drowned-citadel.png](painted/map-drowned-citadel.png) | 1280 × 720 | 50%, 50% | Sapphire paving and weathered brass at the corners. |

## Sprites

Anchors use SVG viewBox units measured from the top left. Scale the anchor with the image. Numbered animation frames play in the listed order and loop unless marked once. Static sprites have no frame timer.

| SVG | Display (px) | Anchor (x, y) | Frame and duration | Use |
| --- | --- | --- | --- | --- |
| [needle-coral-1.svg](sprites/needle-coral-1.svg) | 64 × 64 | 56, 56 | Static | Sapphire spines, growth 1 of 3 |
| [needle-coral-2.svg](sprites/needle-coral-2.svg) | 80 × 80 | 56, 56 | Static | Sapphire spines, growth 2 of 3 |
| [needle-coral-3.svg](sprites/needle-coral-3.svg) | 96 × 96 | 56, 56 | Static | Sapphire spines, growth 3 of 3 |
| [brain-coral-1.svg](sprites/brain-coral-1.svg) | 64 × 64 | 56, 56 | Static | Folded salmon lobes, growth 1 of 3 |
| [brain-coral-2.svg](sprites/brain-coral-2.svg) | 80 × 80 | 56, 56 | Static | Folded salmon lobes, growth 2 of 3 |
| [brain-coral-3.svg](sprites/brain-coral-3.svg) | 96 × 96 | 56, 56 | Static | Folded salmon lobes, growth 3 of 3 |
| [fan-coral-1.svg](sprites/fan-coral-1.svg) | 64 × 64 | 56, 56 | Static | Veined jade fans, growth 1 of 3 |
| [fan-coral-2.svg](sprites/fan-coral-2.svg) | 80 × 80 | 56, 56 | Static | Veined jade fans, growth 2 of 3 |
| [fan-coral-3.svg](sprites/fan-coral-3.svg) | 96 × 96 | 56, 56 | Static | Veined jade fans, growth 3 of 3 |
| [lantern-polyp-1.svg](sprites/lantern-polyp-1.svg) | 64 × 64 | 56, 56 | Static | Brass petal cups with amber centers, growth 1 of 3 |
| [lantern-polyp-2.svg](sprites/lantern-polyp-2.svg) | 80 × 80 | 56, 56 | Static | Brass petal cups with amber centers, growth 2 of 3 |
| [lantern-polyp-3.svg](sprites/lantern-polyp-3.svg) | 96 × 96 | 56, 56 | Static | Brass petal cups with amber centers, growth 3 of 3 |
| [fused-prism-crown.svg](sprites/fused-prism-crown.svg) | 96 × 96 | 56, 56 | Static | Radiant fused crown, needle or lantern family |
| [fused-tide-rosette.svg](sprites/fused-tide-rosette.svg) | 96 × 96 | 56, 56 | Static | Folded central colony and jade fans, brain or fan family |
| [heart-coral.svg](sprites/heart-coral.svg) | 96 × 96 | 56, 56 | Static | Home base, ember core and pale branches |
| [socket-tile.svg](sprites/socket-tile.svg) | 64 × 64 | 56, 56 | Static | Empty planting socket |
| [smog-eel-swim-1.svg](sprites/smog-eel-swim-1.svg) | 80 × 50 | 88, 36 | 1/4 · 125 ms | Head joint, facing right |
| [smog-eel-swim-2.svg](sprites/smog-eel-swim-2.svg) | 80 × 50 | 88, 36 | 2/4 · 125 ms | Head joint, facing right |
| [smog-eel-swim-3.svg](sprites/smog-eel-swim-3.svg) | 80 × 50 | 88, 36 | 3/4 · 125 ms | Head joint, facing right |
| [smog-eel-swim-4.svg](sprites/smog-eel-swim-4.svg) | 80 × 50 | 88, 36 | 4/4 · 125 ms | Head joint, facing right |
| [rust-crab-walk-1.svg](sprites/rust-crab-walk-1.svg) | 64 × 56 | 61, 56 | 1/4 · 115 ms | Carapace center, facing right |
| [rust-crab-walk-2.svg](sprites/rust-crab-walk-2.svg) | 64 × 56 | 61, 56 | 2/4 · 115 ms | Carapace center, facing right |
| [rust-crab-walk-3.svg](sprites/rust-crab-walk-3.svg) | 64 × 56 | 61, 56 | 3/4 · 115 ms | Carapace center, facing right |
| [rust-crab-walk-4.svg](sprites/rust-crab-walk-4.svg) | 64 × 56 | 61, 56 | 4/4 · 115 ms | Carapace center, facing right |
| [oil-ray-glide-1.svg](sprites/oil-ray-glide-1.svg) | 72 × 60 | 83, 50 | 1/4 · 150 ms | Facing right. Draw at 38% opacity during stealth |
| [oil-ray-glide-2.svg](sprites/oil-ray-glide-2.svg) | 72 × 60 | 83, 50 | 2/4 · 150 ms | Facing right. Draw at 38% opacity during stealth |
| [oil-ray-glide-3.svg](sprites/oil-ray-glide-3.svg) | 72 × 60 | 83, 50 | 3/4 · 150 ms | Facing right. Draw at 38% opacity during stealth |
| [oil-ray-glide-4.svg](sprites/oil-ray-glide-4.svg) | 72 × 60 | 83, 50 | 4/4 · 150 ms | Facing right. Draw at 38% opacity during stealth |
| [dredge-maw-1.svg](sprites/dredge-maw-1.svg) | 132 × 90 | 88, 60 | 1/4 · 180 ms | Armored body center, jaws face right |
| [dredge-maw-2.svg](sprites/dredge-maw-2.svg) | 132 × 90 | 88, 60 | 2/4 · 110 ms | Armored body center, jaws face right |
| [dredge-maw-3.svg](sprites/dredge-maw-3.svg) | 132 × 90 | 88, 60 | 3/4 · 160 ms | Armored body center, jaws face right |
| [dredge-maw-4.svg](sprites/dredge-maw-4.svg) | 132 × 90 | 88, 60 | 4/4 · 120 ms | Armored body center, jaws face right |
| [needle.svg](sprites/needle.svg) | 32 × 10 | 58, 8 | Static | Projectile tip, right-facing |
| [pulse-ring.svg](sprites/pulse-ring.svg) | 96 × 96 | 48, 48 | Single · 240 ms fade | Brain Coral pulse, scale outward |
| [slow-ripple.svg](sprites/slow-ripple.svg) | 96 × 96 | 48, 48 | Single · 300 ms fade | Interrupted teal ripple from Fan Coral |
| [reveal-beam.svg](sprites/reveal-beam.svg) | 112 × 36 | 4, 18 | Single · 150 ms fade | Lantern origin at left, stretch to target |
| [hit-sparks.svg](sprites/hit-sparks.svg) | 30 × 30 | 30, 30 | Single · 90 ms | Impact center |
| [current-straight.svg](sprites/current-straight.svg) | 64 × 64 | 32, 32 | Static | West to east, rotate for other headings |
| [current-bend.svg](sprites/current-bend.svg) | 64 × 64 | 32, 32 | Static | West to south, rotate or mirror for other turns |
| [current-fork.svg](sprites/current-fork.svg) | 64 × 64 | 32, 32 | Static | West entry, east and south exits at high tide |
| [sandbar.svg](sprites/sandbar.svg) | 64 × 64 | 32, 32 | Static | Low-tide closure, rotate across the blocked lane |
| [relic-ember-spores.svg](sprites/relic-ember-spores.svg) | 48 × 48 | 40, 40 | Static | Three warm spore sacs, burn modifier |
| [relic-split-needle.svg](sprites/relic-split-needle.svg) | 48 × 48 | 40, 40 | Static | Forked sapphire spine |
| [relic-echo-conch.svg](sprites/relic-echo-conch.svg) | 48 × 48 | 40, 40 | Static | Ridged shell with two echo marks |
| [relic-tidal-knot.svg](sprites/relic-tidal-knot.svg) | 48 × 48 | 40, 40 | Static | Looped sea-green current knot |
| [relic-watch-glass.svg](sprites/relic-watch-glass.svg) | 48 × 48 | 40, 40 | Static | Brass eye-shaped lens |
| [relic-basalt-keel.svg](sprites/relic-basalt-keel.svg) | 48 × 48 | 40, 40 | Static | Heavy wedge of silver-edged basalt |
| [relic-pearl-cache.svg](sprites/relic-pearl-cache.svg) | 48 × 48 | 40, 40 | Static | Three pearls in a scalloped cup |
| [relic-sunken-bell.svg](sprites/relic-sunken-bell.svg) | 48 × 48 | 40, 40 | Static | Salvaged patinated bell |
| [relic-salt-bloom.svg](sprites/relic-salt-bloom.svg) | 48 × 48 | 40, 40 | Static | Fan of pale salt crystals |

<details>
<summary>Painting prompts</summary>

One original, full-bleed stylized-concept game matte painting. Landscape 16:9, largest native widescreen resolution available, ideally 3840x2160. The Reef house art: fine expressive painted edges, salt-worn iron and basalt, narrow painted silver rims, sapphire glass, restrained brass and ember accents. Strong designed shapes, subtle atmospheric depth, credible lighting. Entire image is unlettered. No typography, text, logos, UI, map symbols, numbers, border, signature or watermark.

**cover**

Directly overhead, a confrontation on a submerged reef. A gigantic and original Dredge Maw, an armored chiton-like red-black scavenger with a split wedge of rusted basalt armor, corrugated back plates and a huge mechanical crushing jaw, enters from upper right. A brilliant branching Heart Coral, delicate living bone-white fingers with an ember heart, grows on a black basalt outcrop lower left. Small sapphire-tipped needle coral and a sea-green lace fan surround the heart. A curving swirl of clear teal water between them. Frame both great silhouettes together at thumbnail size. Painted fantasy ecology, striking ember against navy. No human figures, lettering or game overlays.

**map-kelp-gate**

Strict camera straight down onto a submerged seabed, orthographic overhead strategy-game map background. Kelp Gate: two natural basalt shoulders dressed in flowing ochre bull kelp frame broad clear teal sand. Middle 75 percent of image is a calm, evenly lit field for gameplay; faint rippled sand visible so it feels underwater. Arrange the sharpest kelp and basalt details along perimeter, no tall objects in center, no horizon, no lanes, towers, sockets, grid or inhabitants. Underwater field naturalist painting, soft caustics and crisp outer edges.

**map-wreck-yard**

Strict overhead orthographic view of a sunken wreck yard seabed for a top-down strategy game. A cropped skeleton of a collapsed ship hull along the top margin and an oxidized anchor plate near bottom left. Copper patina, ochre sand, charcoal iron and faded blue-green water. The playable center 75 percent stays quiet, open and fairly dark, allowing later lane and socket overlays. No perspective horizon, lanes, grid, towers, enemy units or markings.

**map-drowned-citadel**

Straight down orthographic view of the ruined floor of a drowned citadel, entirely submerged. Fractured sapphire-blue slate paving under dim clear blue water in the broad open middle. Chunky cropped basalt buttress foundations and brass rings on the outer margins only. A few glints of pale silver and ember at the edges. Strong ancient architectural identity even in the open playfield. No walls obscuring the center, lanes, grid overlay, enemies, corals, UI or inscriptions.

</details>

## Design notes from GPT

Stage changes add spines, branching fans, folded lobes or polyp cups. Keep the center anchored as the colony grows. The two fused silhouettes can be shared between same-type fusion outcomes as documented in the sprite table. The nine relic icons include Ember Spores and eight original motifs for the remaining relic slots.

