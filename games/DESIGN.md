# Reef Originals — three browser games

Purpose: the first browser-play titles on The Reef, built by the site team. Each takes a proven, popular web-game *genre* and adds its own twist. All names, characters, art and levels are original; none copies a specific existing game.

Shared rules
- Tech: TypeScript + Vite + HTML Canvas 2D, no engine. Each game builds to a self-contained static folder (`index.html` + assets) under 2 MB, playable on desktop (mouse/keyboard) and phone (touch), 60 fps on a mid-range laptop.
- Look: The Reef's material language — salt-worn iron, basalt, painted silver rim light, sapphire glass, warm brass/ember accents, deep ink-blue sea. Palette anchors: ink `#05080e`, deep sea `#0b1a2a`, sapphire `#3d7bff`, sea-glass `#5fd3c6`, brass `#c9a45c`, ember `#ff8a3d`, bone `#e9e4d8`, danger `#ff4d5e`.
- Seals are harbor seals: plump torpedo body, mottled grey, rounded dog-like head with whiskers, **no dorsal fin**, short front flippers, paired rear flippers.
- Every game: title screen, pause, settings (sound, reduced motion), local best scores, a "Send feedback" button that talks to The Reef through `postMessage` when embedded.

---

## 1. Lantern Dive — one-touch descent arcade
Genre: one-button endless arcade (tap to swim). Twist: **your light is your fuel.**

- You are **Pip**, a young harbor seal carrying a small brass lantern down the Sunken Trench.
- The world scrolls upward as Pip sinks. Hold/tap to kick toward the surface side (left/right steering by tilt of the swim: hold = swim up-and-forward, release = sink), weaving through gaps in basalt spires, wreck beams and jellyfish curtains.
- The lantern's light radius shrinks steadily; darkness closes in (the screen is lit only around Pip). Collect **glow pearls** to refill it. At zero light you can't see hazards but can still survive on memory: a run ends on collision, not on darkness.
- Depth zones every 250 m change palette, hazards and music: Kelp Shelf → Wreck Field → Lantern Ruins → The Abyss (bioluminescent).
- Hazards: spires, swinging wreck chains, drifting jellyfish (sting = brief stun), angler lures (fake pearls that pull you in), current streams (push sideways).
- Between runs: spend pearls in **the Tackle Shop**: bigger lantern, slower drain, one-time shield bubble, magnet for pearls, a starting depth checkpoint.
- **Daily Dive**: one seeded run per day, same layout for everyone, best depth shown on a Pod leaderboard (later via Reef SDK).

Sprites/visuals needed
- Pip (side view, facing right): swim cycle 4 frames, sink/idle 2 frames, hurt 1 frame, holding a small brass lantern in the mouth or front flipper. ~96×64 px display size.
- Glow pearl (small, sapphire-white glow), angler lure (looks like a pearl on a stalk, subtle tell: faint red tint).
- Jellyfish (3 frames pulse), basalt spire pieces (top/bottom/edge tiles), wreck beam and chain links.
- 4 zone backgrounds (parallax far layer), 9:16 and 16:9 friendly (we tile/crop).
- Title art and Reef store cover (16:9).

## 2. Tidepool Merge — sliding merge puzzle
Genre: swipe-to-slide number-merge puzzle. Twist: **the tide moves the board too, and you build toward a lantern.**

- 5×5 tidepool. Swipe to slide all pieces; two equal pieces merge into the next tier.
- Tiers (no numbers, readable shapes): grain of sand → pebble → cockle shell → spiral shell → pearl → sea-glass → brass gear → compass → small lantern → **Great Lantern** (win).
- **The tide**: every 8 moves the tide comes in from a marked side and shifts one row/column by one cell (pieces that would fall off wash ashore as score). Shown in advance with a wave indicator so it's strategy, not luck.
- **Barnacle rocks**: immovable blockers that crack after 2 adjacent merges.
- **Crab**: occasionally walks across a row and steals the lowest piece it touches unless a merge happens next to it (tap to shoo, costs one move).
- Power: **Undo shell** (earn one per 500 points, max 2).
- Modes: Endless, Tide Charts (30 hand-made goal levels: "build a compass in 40 moves"), Daily Pool (seeded).

Sprites/visuals needed
- 10 tier pieces as clean icons, ~128×128 each, each with a unique silhouette AND colour so they read for colour-blind players.
- Tile slot (wet sand cell), barnacle rock (intact + cracked), crab (walk 4 frames), tide wave indicator, splash/merge particle sprite.
- Board backdrop (rock pool seen from above, 16:9 and portrait friendly).
- Store cover (16:9).

## 3. Reef Wardens — tower defense with growing towers
Genre: lane tower defense. Twist: **towers are living coral that grow, and the tide rewrites the path.**

- Waves of **Smog Eels**, **Rust Crabs**, **Oil Rays** and a boss **Dredge Maw** follow the current toward the Heart Coral.
- Plant 4 coral types on reef sockets: Needle Coral (fast single shots), Brain Coral (slow area pulse), Fan Coral (slows enemies), Lantern Polyp (reveals stealthy enemies, buffs neighbours).
- Corals **grow** on their own: XP from kills levels them up visibly (bigger, brighter). Two same-type corals next to each other can **fuse** into a rare form.
- **Tide phases**: between waves the tide switches; high tide opens a second current lane, low tide exposes sandbars that block one. Plan for both.
- After each boss: pick one of three **Relics** (roguelite modifier), e.g. "Ember Spores: corals burn targets".
- 3 maps (Kelp Gate, Wreck Yard, Drowned Citadel), 15 waves each, endless mode after.

Sprites/visuals needed
- 4 coral towers × 3 growth stages (top-down, ~64–96 px), plus fused forms (2).
- Enemies: Smog Eel (4-frame swim), Rust Crab (4-frame walk), Oil Ray (4-frame glide, semi-transparent when stealthed), Dredge Maw boss (larger, 4 frames). Top-down.
- Projectiles/effects: needle, pulse ring, slow ripple, reveal beam, hit sparks.
- Heart Coral (base), socket tile, path/current tiles, 3 map backgrounds (top-down, 16:9).
- Relic icons ×9, store cover (16:9).
