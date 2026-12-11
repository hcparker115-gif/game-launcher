import { rng } from "../shared/engine";
import { newState, move, canMove, level, type State, type Dir } from "./src/board";
const DIRS: Dir[] = ["L", "R", "U", "D"];
function pick(s: State, seed: number): Dir | null {
  let best: Dir | null = null, bv = -1e9;
  for (const d of DIRS) { const r = move(s, d, rng(seed)); if (!r.moved) continue;
    const v = r.state.score - s.score + r.state.grid.filter((c) => c === null).length * 3 + r.state.best * 20; if (v > bv) { bv = v; best = d; } }
  return best;
}
for (const te of [10, 8, 6]) for (const rocks of [[] as number[], level(8).rocks]) {
  const at: number[][] = Array.from({ length: 11 }, () => []);
  for (let t = 0; t < 12; t++) {
    let s = newState(rng(t * 13 + 1), { tideEvery: te, rocks }); const seed = t * 13 + 1;
    while (s.best < 10 && s.moves < 1500) { const sd = seed * 31 + s.moves * 7919 + 17; const d = pick(s, sd); if (!d) break; const b = s.best; s = move(s, d, rng(sd)).state; if (s.best > b) at[s.best].push(s.moves); }
  }
  const med = (a: number[]) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : -1; };
  console.log(`tide${te} rocks${rocks.length}: ` + [4,5,6,7,8,9].map((g) => `t${g}:${med(at[g])}(${at[g].length})`).join(" "));
}
