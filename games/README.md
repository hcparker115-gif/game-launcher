# Reef Originals

Three browser games made for The Reef. GPT painted and drew all the art; Claude wrote the code. Each game builds to a small, self-contained static site (no server, no tracking, saves stay in the player's browser).

| Game | Genre | What makes it ours |
| --- | --- | --- |
| **Lantern Dive** | One-touch descent | The lantern is fuel. Pearls refill it, chains of pearls refill it faster, skimming past hazards feeds it, and when it runs dry the dark takes you. Four painted zones, a brass line marks your record depth, Daily Dive, Tackle Shop upgrades. |
| **Tidepool Merge** | Sliding merge puzzle | A tide shifts one row or column every few moves (and washes the edge piece ashore), barnacle rocks split lines, a crab steals small pieces, undo shells are earned. 30 Tide Charts levels, Daily Pool, endless mode with rising pressure. |
| **Reef Wardens** | Tower defense | Towers are living coral that grow as they fight and fuse in pairs. The tide flips every wave, opening or sandbarring a second channel. Hidden Oil Rays need Lantern light. Relic choices after each Dredge Maw. 3 maps, 15 waves each, then endless. |

## Run and build

```sh
npm install
GAME=tidepool-merge npx vite --config vite.config.ts   # dev server for one game
npm run build                                          # builds every game into dist/<game>/
npm run typecheck
```

On Windows PowerShell: `$env:GAME='tidepool-merge'; npx vite --config vite.config.ts`.

Each `dist/<game>/` folder is the whole game: open `index.html` from any static host. Paths are relative, so it works from a subfolder or an isolated play domain.

## Layout

- `shared/engine.ts`: canvas stage, fixed-step loop, seeded RNG, saves, synth sound effects and generative ambient music.
- `shared/reef.ts`: the postMessage bridge to The Reef (ready, score, feedback, error, pause). It only talks to `thereef.games` and localhost.
- `shared/ui.css`: menus and HUD in the Reef style.
- `<game>/src/`: game code. Tidepool's rules (`board.ts`) and Reef Wardens' simulation (`game.ts`) have no drawing code, so they can be tested headless.
- `<game>/art/`: GPT's art. `painted/` holds the PNG masters, `web/` holds the optimized WebP copies the game loads (`node tools/optimize-art.cjs <game>`), and `sprites/` holds the SVGs. Each game's `ART.md` lists sizes, anchors and frame timings.

## Launch options (reef-prefs)

A build can honour the player's launch options. Tick the ones it reads under **Build details → Launch options** on the game page. The player then appends them to the URL hash next to the saves:

```
#reef-save=<json>&reef-prefs={"mute":true,"motion":true,"bigtext":true}
```

Keys are present only when switched on: `mute` (start with sound off), `motion` (reduced motion: no screen shake, flashes or parallax) and `bigtext` (larger UI text). Read them before starting audio or the first frame:

```ts
const m = /[#&]reef-prefs=([^&]*)/.exec(location.hash);
const prefs = m ? JSON.parse(decodeURIComponent(m[1])) : {};
```

The three Originals don't read them yet, so their boxes are unticked and the toggles stay hidden.

## Balance checks

The puzzle and tower-defense balance was tuned with bots, not guesses:

```sh
# from ../web (it has tsx installed)
npx tsx ../games/tidepool-merge/sim.ts   # every Tide Chart: bot win rate and moves to spare; endless run length
npx tsx ../games/reef-wardens/sim.ts     # a sensible builder plays each map 6 times; what leaks and when
```

Current targets: Tide Charts get harder in bands, with a tide-aware bot winning about 70–85% of late charts. In Reef Wardens, Kelp Gate is winnable with damage taken, Wreck Yard occasionally beats the bot, and Drowned Citadel is the real test.
