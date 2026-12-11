import { rng } from "../shared/engine";
import { newState, move, canMove, level, LEVELS, type State, type Dir } from "./src/board";
const DIRS: Dir[] = ["L", "R", "U", "D"];
// Greedy: pick the move that maximizes (score gain + empty cells*3), with 1-step lookahead.
function pick(s: State, seed: number): Dir | null {
  let best: Dir | null = null, bv = -1e9;
  for (const d of DIRS) {
    const r = move(s, d, rng(seed));
    if (!r.moved) continue;
    const empty = r.state.grid.filter((c) => c === null).length;
    const v = r.state.score - s.score + empty * 3 + r.state.best * 20 - r.washed.reduce((t, w) => t + 2 ** w.tier * 3, 0);
    if (v > bv) { bv = v; best = d; }
  }
  return best;
}
function play(s: State, seed: number, limit: number, goal: number) {
  while (s.moves < limit && s.best < goal && s.moves < 4000) {
    const d = pick(s, seed * 31 + s.moves * 7919 + 17);
    if (!d) break;
    s = move(s, d, rng(seed * 31 + s.moves * 7919 + 17)).state;
  }
  return s;
}
const rows: string[] = [];
for (let n = 1; n <= LEVELS; n++) {
  const lv = level(n);
  let wins = 0, spare = 0;
  const T = 40;
  for (let t = 0; t < T; t++) {
    const seed = lv.seed + t * 1009;
    const s = play(newState(rng(seed), { tideEvery: lv.tideEvery, rocks: lv.rocks, start: lv.start }), seed, lv.moves, lv.goal);
    if (s.best >= lv.goal) { wins++; spare += (lv.moves - s.moves) / lv.moves; }
  }
  rows.push(`L${n} goal${lv.goal} moves${lv.moves} win ${Math.round((wins / T) * 100)}% spare ${wins ? Math.round((spare / wins) * 100) : 0}%`);
}
console.log(rows.join("\n"));
let tot = 0, bestT = 0; const tiers: number[] = [];
for (let t = 0; t < 30; t++) { const s = play(newState(rng(t + 5), { pressure: true }), t + 5, 99999, 99); tot += s.score; tiers.push(s.moves); bestT = Math.max(bestT, s.best); }
console.log("endless avg score", Math.round(tot / 30), "run lengths", tiers.join(","));
