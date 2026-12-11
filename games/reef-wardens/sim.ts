// Headless balance check: a sensible bot plays each map. Run: npx tsx reef-wardens/sim.ts
import { rng } from "../shared/engine";
import { MAPS, newGame, callWave, step, plant, feed, feedCost, fuse, fusePartner, takeRelic, cellCenter, coralAt, CORALS, TILE, type Game, type Kind, type Pt } from "./src/game";

function coverage(g: Game, cell: Pt, range: number) {
  const p = cellCenter(cell);
  let n = 0;
  g.prep.lanes.forEach((l, li) => {
    for (const c of l.cells) { const q = cellCenter(c); if (Math.hypot(q.x - p.x, q.y - p.y) <= range * TILE) n += li === 0 ? 1 : 0.7; }
  });
  return n;
}
const ORDER: Kind[] = ["needle", "needle", "fan", "brain", "lantern", "needle", "brain", "needle", "fan", "lantern"];

function spend(g: Game, skill: number) {
  for (let guard = 0; guard < 30; guard++) {
    for (const c of g.corals) if (fusePartner(g, c)) fuse(g, c.id);
    const kind = ORDER[g.corals.length % ORDER.length];
    const free = g.prep.sockets.filter((s) => !coralAt(g, s));
    // A skilled player feeds strong corals before planting weak new ones.
    const feedable = g.corals.filter((c) => feedCost(c) > 0).sort((a, b) => coverage(g, b.cell, 2.5) - coverage(g, a.cell, 2.5));
    if (g.corals.length >= 6 && feedable.length && Math.random() < skill && g.pearls >= feedCost(feedable[0])) { feed(g, feedable[0].id); continue; }
    if (free.length && g.pearls >= CORALS[kind].cost) {
      const best = free.sort((a, b) => coverage(g, b, CORALS[kind].range) - coverage(g, a, CORALS[kind].range))[0];
      plant(g, best, kind);
      continue;
    }
    if (feedable.length && g.pearls >= feedCost(feedable[0])) { feed(g, feedable[0].id); continue; }
    break;
  }
}

for (const map of MAPS) {
  const res: string[] = [];
  const leaks: Record<string, number> = {};
  for (let t = 0; t < 6; t++) {
    const g = newGame(map);
    const r = rng(1000 + t);
    while (!g.won && !g.lost) {
      if (g.offer) takeRelic(g, g.offer[0]);
      spend(g, 0.7);
      callWave(g, r);
      let guard = 0;
      while (g.inWave && !g.lost && guard++ < 30 * 400) { step(g, 1 / 30, r); for (const e of g.events) if (e.type === "leak") leaks[e.enemy + "@" + g.wave] = (leaks[e.enemy + "@" + g.wave] ?? 0) + 1; g.events.length = 0; }
      if (g.offer) takeRelic(g, g.offer[0]);
    }
    res.push(`[${g.corals.length}c ${g.corals.filter((c) => c.fused).length}f] ` + (g.won ? `WON lives ${g.lives}` : `lost w${g.wave}`));
  }
  console.log(map.name.padEnd(16), res.join(" | "));
  console.log("   leaks", JSON.stringify(leaks));
}
