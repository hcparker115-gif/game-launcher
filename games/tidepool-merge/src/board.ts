// Tidepool Merge rules, kept free of drawing code so they can be tested alone.
import type { Rng } from "@shared/engine";

export const N = 5;
export const MAX_TIER = 10;
export type Dir = "L" | "R" | "U" | "D";
export type Tile = { kind: "tile"; id: number; tier: number };
export type Rock = { kind: "rock"; id: number; hp: number };
export type Cell = Tile | Rock | null;
export type Side = Dir; // the side the tide comes in from
export type Crab = { row: number; col: number; step: 1 | -1 };

export type State = {
  grid: Cell[];
  score: number;
  moves: number;
  nextId: number;
  tideEvery: number;
  tideIn: number;
  tide: { side: Side; line: number };
  crab: Crab | null;
  crabIn: number;
  undos: number;
  undoEarnedAt: number;
  best: number; // highest tier made
  /** Endless pressure: rocks grow and the tide quickens over time. */
  pressure?: boolean;
  baseTide?: number;
};

export type Anim = { id: number; from: number; to: number; gone?: boolean };
export type MoveResult = {
  state: State;
  moved: boolean;
  anims: Anim[];
  merges: { at: number; tier: number }[];
  washed: { at: number; tier: number }[];
  stolen: { at: number; tier: number } | null;
  crabScared: boolean;
  spawned: number | null;
  rocksBroken: number[];
  tideHit: boolean;
  rockGrown?: number;
  deposited: number[];
};

export const idx = (r: number, c: number) => r * N + c;
export const rowOf = (i: number) => Math.floor(i / N);
export const colOf = (i: number) => i % N;
export const tierPoints = (t: number) => 2 ** t;

const clone = (s: State): State => ({ ...s, grid: s.grid.map((c) => (c ? { ...c } : null)), tide: { ...s.tide }, crab: s.crab ? { ...s.crab } : null });

/** Cell indices of one line, ordered starting from the edge pieces slide toward. */
function line(dir: Dir, k: number): number[] {
  const out: number[] = [];
  for (let j = 0; j < N; j++) {
    if (dir === "L") out.push(idx(k, j));
    else if (dir === "R") out.push(idx(k, N - 1 - j));
    else if (dir === "U") out.push(idx(j, k));
    else out.push(idx(N - 1 - j, k));
  }
  return out;
}

export type NewOpts = { tideEvery?: number; rocks?: number[]; start?: { at: number; tier: number }[]; pressure?: boolean };
export function newState(rand: Rng, opts: NewOpts = {}): State {
  const s: State = {
    grid: Array<Cell>(N * N).fill(null), score: 0, moves: 0, nextId: 1,
    tideEvery: opts.tideEvery ?? 8, tideIn: opts.tideEvery ?? 8, tide: { side: "L", line: 0 },
    crab: null, crabIn: 14 + rand.int(0, 6), undos: 0, undoEarnedAt: 0, best: 1,
    pressure: opts.pressure ?? false, baseTide: opts.tideEvery ?? 8,
  };
  for (const at of opts.rocks ?? []) s.grid[at] = { kind: "rock", id: s.nextId++, hp: 2 };
  for (const p of opts.start ?? []) { s.grid[p.at] = { kind: "tile", id: s.nextId++, tier: p.tier }; s.best = Math.max(s.best, p.tier); }
  announceTide(s, rand);
  spawn(s, rand);
  spawn(s, rand);
  return s;
}

function announceTide(s: State, rand: Rng) {
  s.tide = { side: rand.pick(["L", "R", "U", "D"] as const), line: rand.int(0, N - 1) };
}

function spawn(s: State, rand: Rng): number | null {
  const empty = s.grid.flatMap((c, i) => (c === null && !(s.crab && idx(s.crab.row, s.crab.col) === i) ? [i] : []));
  if (!empty.length) return null;
  const at = rand.pick(empty);
  s.grid[at] = { kind: "tile", id: s.nextId++, tier: rand.chance(0.12) ? 2 : 1 };
  return at;
}

/** Slide and merge without side effects beyond the grid. */
function slide(s: State, dir: Dir) {
  const anims: Anim[] = [];
  const merges: { at: number; tier: number }[] = [];
  let moved = false;
  for (let k = 0; k < N; k++) {
    const cells = line(dir, k);
    // Rocks split a line into independent segments.
    let seg: number[] = [];
    const segments: number[][] = [];
    for (const i of cells) {
      if (s.grid[i]?.kind === "rock") { if (seg.length) segments.push(seg); seg = []; }
      else seg.push(i);
    }
    if (seg.length) segments.push(seg);
    for (const sg of segments) {
      const tiles = sg.map((i) => s.grid[i]).filter((c): c is Tile => c?.kind === "tile");
      const fromOf = new Map(sg.flatMap((i) => (s.grid[i]?.kind === "tile" ? [[s.grid[i]!.id, i] as const] : [])));
      const placed: Tile[] = [];
      for (let t = 0; t < tiles.length; t++) {
        const a = tiles[t];
        const b = tiles[t + 1];
        const target = sg[placed.length];
        if (b && b.tier === a.tier && a.tier < MAX_TIER) {
          const merged: Tile = { kind: "tile", id: a.id, tier: a.tier + 1 };
          anims.push({ id: a.id, from: fromOf.get(a.id)!, to: target }, { id: b.id, from: fromOf.get(b.id)!, to: target, gone: true });
          merges.push({ at: target, tier: merged.tier });
          placed.push(merged);
          moved = true;
          t++;
        } else {
          if (fromOf.get(a.id) !== target) moved = true;
          anims.push({ id: a.id, from: fromOf.get(a.id)!, to: target });
          placed.push(a);
        }
      }
      sg.forEach((i, j) => { s.grid[i] = placed[j] ?? null; });
    }
  }
  return { anims, merges, moved };
}

export function canMove(s: State) {
  return (["L", "R", "U", "D"] as const).some((d) => slide(clone(s), d).moved);
}

/** One player move: slide, merge, rocks, crab, tide, spawn. Returns a new state. */
export function move(prev: State, dir: Dir, rand: Rng): MoveResult {
  const s = clone(prev);
  const { anims, merges, moved } = slide(s, dir);
  const out: MoveResult = { state: prev, moved, anims, merges, washed: [], stolen: null, crabScared: false, spawned: null, rocksBroken: [], tideHit: false, deposited: [] };
  if (!moved) return out;
  return afterTurn(s, rand, out);
}

/** Shooing the crab costs a turn but no slide. */
export function shoo(prev: State, rand: Rng): MoveResult {
  const s = clone(prev);
  const out: MoveResult = { state: prev, moved: true, anims: [], merges: [], washed: [], stolen: null, crabScared: true, spawned: null, rocksBroken: [], tideHit: false, deposited: [] };
  s.crab = null;
  s.crabIn = 12 + rand.int(0, 8);
  return afterTurn(s, rand, out);
}

function afterTurn(s: State, rand: Rng, out: MoveResult): MoveResult {
  s.moves++;
  for (const m of out.merges) {
    s.score += tierPoints(m.tier);
    s.best = Math.max(s.best, m.tier);
    // Each merge next to a barnacle rock cracks it; two cracks break it.
    for (const n of neighbours(m.at)) {
      const c = s.grid[n];
      if (c?.kind === "rock") {
        c.hp--;
        if (c.hp <= 0) { s.grid[n] = null; out.rocksBroken.push(n); s.score += 50; }
      }
    }
  }

  // Crab: scared off by a merge next to it; otherwise it steals a small piece it stands on, then walks on.
  if (s.crab) {
    const at = idx(s.crab.row, s.crab.col);
    if (out.merges.some((m) => m.at === at || neighbours(at).includes(m.at))) {
      s.crab = null;
      out.crabScared = true;
      s.crabIn = 12 + rand.int(0, 8);
    } else {
      const here = s.grid[at];
      if (here?.kind === "tile" && here.tier <= 4) {
        out.stolen = { at, tier: here.tier };
        s.grid[at] = null;
        s.crab = null;
        s.crabIn = 12 + rand.int(0, 8);
      } else {
        const nc = s.crab.col + s.crab.step;
        const blocked = nc < 0 || nc >= N || s.grid[idx(s.crab.row, nc)]?.kind === "rock";
        if (blocked) { s.crab = null; s.crabIn = 12 + rand.int(0, 8); }
        else s.crab.col = nc;
      }
    }
  } else if (--s.crabIn <= 0) {
    const step: 1 | -1 = rand.chance(0.5) ? 1 : -1;
    const row = rand.int(0, N - 1);
    const col = step === 1 ? 0 : N - 1;
    if (s.grid[idx(row, col)]?.kind !== "rock") s.crab = { row, col, step };
    else s.crabIn = 3;
  }

  // Tide: shift the announced line one cell away from the side it comes from.
  if (--s.tideIn <= 0) {
    out.tideHit = true;
    const dir: Dir = ({ L: "R", R: "L", U: "D", D: "U" } as const)[s.tide.side];
    const cells = line(dir, s.tide.line); // starts at the far edge
    for (let j = 0; j < N; j++) {
      const i = cells[j];
      const c = s.grid[i];
      if (c?.kind !== "tile") continue;
      if (j === 0) { out.washed.push({ at: i, tier: c.tier }); s.score += Math.floor(tierPoints(c.tier) / 2); s.grid[i] = null; continue; }
      const dest = cells[j - 1];
      if (s.grid[dest] === null) { s.grid[dest] = c; s.grid[i] = null; out.anims.push({ id: c.id, from: i, to: dest }); }
    }
    if (s.pressure) {
      // Endless: the tide also carries sand in on its line, more as the run goes on.
      const open = cells.filter((i) => s.grid[i] === null && !(s.crab && idx(s.crab.row, s.crab.col) === i)).reverse();
      for (const i of open.slice(0, 1 + Math.floor(s.moves / 200))) { s.grid[i] = { kind: "tile", id: s.nextId++, tier: 1 }; out.deposited.push(i); }
      s.tideEvery = Math.max(4, (s.baseTide ?? 8) - Math.floor(s.moves / 150));
    }
    s.tideIn = s.tideEvery;
    announceTide(s, rand);
  }

  // Endless pressure: a barnacle rock settles every 75 moves, up to four on the board.
  if (s.pressure && s.moves % 75 === 0 && s.grid.filter((c) => c?.kind === "rock").length < 4) {
    const empty = s.grid.flatMap((c, i) => (c === null && !(s.crab && idx(s.crab.row, s.crab.col) === i) ? [i] : []));
    if (empty.length > 3) { const at = rand.pick(empty); s.grid[at] = { kind: "rock", id: s.nextId++, hp: 2 }; out.rockGrown = at; }
  }

  // Undo shells: one per 500 points, at most two held.
  while (s.score - s.undoEarnedAt >= 500) {
    s.undoEarnedAt += 500;
    s.undos = Math.min(2, s.undos + 1);
  }
  out.spawned = spawn(s, rand);
  // Endless pressure: the pool fills faster as the run goes on.
  if (s.pressure && s.moves % Math.max(2, 6 - Math.floor(s.moves / 150)) === 0) spawn(s, rand);
  out.state = s;
  return out;
}

export function neighbours(i: number) {
  const r = rowOf(i), c = colOf(i);
  const out: number[] = [];
  if (r > 0) out.push(idx(r - 1, c));
  if (r < N - 1) out.push(idx(r + 1, c));
  if (c > 0) out.push(idx(r, c - 1));
  if (c < N - 1) out.push(idx(r, c + 1));
  return out;
}

/** Tide Charts: 30 goal levels from a fixed table so they never change.
 * 1-15 grow the goal from a clean pool. 16-30 start with big pieces already in
 * the pool, so higher goals are a puzzle rather than a grind. Budgets were
 * tuned against a greedy bot (see sim.ts): a tide-aware bot wins most levels with a
 * little to spare, so three stars (40% of moves left) take real planning. */
export type Level = { n: number; goal: number; moves: number; tideEvery: number; rocks: number[]; start: { at: number; tier: number }[]; seed: number };
const BANDS = [
  { goal: 4, start: [] as number[], moves: [18, 15] },
  { goal: 5, start: [], moves: [34, 27] },
  { goal: 6, start: [], moves: [70, 56] },
  { goal: 7, start: [6], moves: [96, 76] },
  { goal: 8, start: [7, 6], moves: [126, 100] },
  { goal: 9, start: [8, 7, 6], moves: [170, 135] },
];
export function level(n: number): Level {
  const band = BANDS[Math.min(BANDS.length - 1, Math.floor((n - 1) / 5))];
  const k = (n - 1) % 5;
  const tideEvery = n < 6 ? 10 : n < 16 ? 8 : n < 26 ? 7 : 6;
  const rockSets = [[], [12], [6, 18], [0, 24], [7, 17], [2, 22, 12], [10, 14], [6, 8, 16, 18]];
  const rocks = rockSets[(n - 1) % rockSets.length];
  const spots = [20, 21, 15, 23, 10, 4].filter((i) => !rocks.includes(i));
  const start = band.start.map((tier, j) => ({ at: spots[j], tier }));
  const moves = Math.round(band.moves[0] + ((band.moves[1] - band.moves[0]) * k) / 4);
  return { n, goal: band.goal, moves, tideEvery, rocks, start, seed: 9001 + n * 97 };
}
export const LEVELS = 30;
