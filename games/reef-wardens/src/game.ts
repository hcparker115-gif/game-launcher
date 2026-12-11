// Reef Wardens simulation: no drawing, so it can be balance-tested headless.
import type { Rng } from "@shared/engine";

export const COLS = 20;
export const ROWS = 11;
export const TILE = 64;
export const OY = 8; // grid top in world px (world is 1280 x 720)

export type Pt = { x: number; y: number };
export type Kind = "needle" | "brain" | "fan" | "lantern";
export type Fused = "crown" | "rosette";
export type EType = "eel" | "crab" | "ray" | "maw";
export type RelicId = "ember" | "split" | "echo" | "knot" | "watch" | "keel" | "pearl" | "bell" | "salt";

export const CORALS: Record<Kind, { name: string; cost: number; range: number; rate: number; dmg: number; blurb: string }> = {
  needle: { name: "Needle Coral", cost: 50, range: 2.6, rate: 0.5, dmg: 9, blurb: "Fast single shots." },
  brain: { name: "Brain Coral", cost: 80, range: 1.8, rate: 1.6, dmg: 15, blurb: "Slow pulse that hits everything near it." },
  fan: { name: "Fan Coral", cost: 60, range: 2.0, rate: 1.0, dmg: 2, blurb: "Ripples that slow the current's riders." },
  lantern: { name: "Lantern Polyp", cost: 70, range: 2.4, rate: 0.8, dmg: 5, blurb: "Reveals hidden rays. Neighbours hit 20% harder." },
};
export const FUSED: Record<Fused, { name: string; range: number; rate: number; dmg: number; blurb: string }> = {
  crown: { name: "Prism Crown", range: 3.2, rate: 0.35, dmg: 20, blurb: "Three needles at once, and it sees hidden rays." },
  rosette: { name: "Tide Rosette", range: 2.4, rate: 1.3, dmg: 34, blurb: "Heavy pulses that also slow." },
};
export const fusedOf = (k: Kind): Fused => (k === "needle" || k === "lantern" ? "crown" : "rosette");

export const ENEMIES: Record<EType, { name: string; hp: number; speed: number; armor: number; reward: number; leak: number }> = {
  eel: { name: "Smog Eel", hp: 28, speed: 1.7, armor: 0, reward: 5, leak: 1 },
  crab: { name: "Rust Crab", hp: 70, speed: 0.95, armor: 3, reward: 9, leak: 2 },
  ray: { name: "Oil Ray", hp: 40, speed: 1.35, armor: 0, reward: 11, leak: 2 },
  maw: { name: "Dredge Maw", hp: 800, speed: 0.5, armor: 4, reward: 100, leak: 10 },
};

export const RELICS: Record<RelicId, { name: string; text: string; icon: string }> = {
  ember: { name: "Ember Spores", text: "Every hit sets the target smouldering.", icon: "relic-ember-spores" },
  split: { name: "Split Needle", text: "Needle corals fire at two targets.", icon: "relic-split-needle" },
  echo: { name: "Echo Conch", text: "Brain pulses ring a second time at half strength.", icon: "relic-echo-conch" },
  knot: { name: "Tidal Knot", text: "Slows are stronger and last twice as long.", icon: "relic-tidal-knot" },
  watch: { name: "Watch Glass", text: "All corals reach 15% further.", icon: "relic-watch-glass" },
  keel: { name: "Basalt Keel", text: "The Heart Coral gains 10 lives.", icon: "relic-basalt-keel" },
  pearl: { name: "Pearl Cache", text: "Kills pay 25% more pearls.", icon: "relic-pearl-cache" },
  bell: { name: "Sunken Bell", text: "When the Heart is struck, nearby enemies are stunned.", icon: "relic-sunken-bell" },
  salt: { name: "Salt Bloom", text: "Armour on crabs and the Maw is halved.", icon: "relic-salt-bloom" },
};
const RELIC_IDS = Object.keys(RELICS) as RelicId[];

export type MapDef = { id: string; name: string; bg: string; heart: Pt; lanes: [Pt[], Pt[]]; hpMul: number; blurb: string };
// Lanes are waypoints in cell coordinates; the first point sits just off the board.
export const MAPS: MapDef[] = [
  {
    id: "kelp-gate", name: "Kelp Gate", bg: "map-kelp-gate", hpMul: 1.1, heart: { x: 18, y: 5 },
    blurb: "A calm basin. The north reef channel opens at high tide.",
    lanes: [
      [{ x: -1, y: 5 }, { x: 4, y: 5 }, { x: 4, y: 2 }, { x: 10, y: 2 }, { x: 10, y: 7 }, { x: 15, y: 7 }, { x: 15, y: 5 }, { x: 18, y: 5 }],
      [{ x: -1, y: 9 }, { x: 12, y: 9 }, { x: 12, y: 7 }, { x: 15, y: 7 }, { x: 15, y: 5 }, { x: 18, y: 5 }],
    ],
  },
  {
    id: "wreck-yard", name: "Wreck Yard", bg: "map-wreck-yard", hpMul: 1.25, heart: { x: 18, y: 5 },
    blurb: "A long switchback, and a channel that drops in from the wreck at high tide.",
    lanes: [
      [{ x: -1, y: 2 }, { x: 3, y: 2 }, { x: 3, y: 8 }, { x: 9, y: 8 }, { x: 9, y: 3 }, { x: 14, y: 3 }, { x: 14, y: 5 }, { x: 18, y: 5 }],
      [{ x: 6, y: -1 }, { x: 6, y: 5 }, { x: 9, y: 5 }, { x: 9, y: 3 }, { x: 14, y: 3 }, { x: 14, y: 5 }, { x: 18, y: 5 }],
    ],
  },
  {
    id: "drowned-citadel", name: "Drowned Citadel", bg: "map-drowned-citadel", hpMul: 1.22, heart: { x: 10, y: 5 },
    blurb: "The Heart sits in the middle. At high tide they come from both sides.",
    lanes: [
      [{ x: -1, y: 1 }, { x: 16, y: 1 }, { x: 16, y: 9 }, { x: 4, y: 9 }, { x: 4, y: 4 }, { x: 10, y: 4 }, { x: 10, y: 5 }],
      [{ x: 20, y: 6 }, { x: 12, y: 6 }, { x: 12, y: 5 }, { x: 10, y: 5 }],
    ],
  },
];

export const cellCenter = (c: Pt): Pt => ({ x: (c.x + 0.5) * TILE, y: OY + (c.y + 0.5) * TILE });

export type Lane = { pts: Pt[]; cum: number[]; len: number; cells: Pt[] };
export type Prepared = { map: MapDef; lanes: Lane[]; sockets: Pt[]; laneCells: Set<string>; sandbar: { at: Pt; angle: number } };
const key = (c: Pt) => `${c.x},${c.y}`;

export function prepare(map: MapDef): Prepared {
  const laneCells = new Set<string>();
  const lanes = map.lanes.map((wp) => {
    const pts = wp.map(cellCenter);
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
    const cells: Pt[] = [];
    for (let i = 1; i < wp.length; i++) {
      const a = wp[i - 1], b = wp[i];
      const n = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));
      for (let k = i === 1 ? 0 : 1; k <= n; k++) {
        const c = { x: a.x + Math.sign(b.x - a.x) * k, y: a.y + Math.sign(b.y - a.y) * k };
        if (c.x >= 0 && c.x < COLS && c.y >= 0 && c.y < ROWS) cells.push(c);
      }
    }
    return { pts, cum, len: cum[cum.length - 1], cells };
  });
  for (const l of lanes) for (const c of l.cells) laneCells.add(key(c));
  // Sockets: every other cell touching a lane, away from the HUD rows.
  const sockets: Pt[] = [];
  for (let y = 1; y < ROWS - 1; y++)
    for (let x = 0; x < COLS; x++) {
      const c = { x, y };
      if ((x + y) % 2 || laneCells.has(key(c)) || (x === map.heart.x && y === map.heart.y)) continue;
      let near = false;
      for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) if (laneCells.has(key({ x: x + dx, y: y + dy }))) { near = true; break; }
      if (near) sockets.push(c);
    }
  // The sandbar closes the side channel at its first cell that isn't shared with the main lane.
  const main = new Set(lanes[0].cells.map(key));
  const alt = lanes[1].cells;
  const j = Math.max(0, alt.findIndex((c) => !main.has(key(c))));
  const at = alt[Math.min(j + 1, alt.length - 1)] ?? alt[0];
  const nx = alt[Math.min(j + 2, alt.length - 1)] ?? at;
  return { map, lanes, sockets, laneCells, sandbar: { at, angle: Math.atan2(nx.y - at.y, nx.x - at.x) } };
}

export function pointAt(l: Lane, d: number): { p: Pt; angle: number } {
  let i = 1;
  while (i < l.pts.length - 1 && l.cum[i] < d) i++;
  const a = l.pts[i - 1], b = l.pts[i];
  const seg = l.cum[i] - l.cum[i - 1] || 1;
  const t = Math.min(1, Math.max(0, (d - l.cum[i - 1]) / seg));
  return { p: { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, angle: Math.atan2(b.y - a.y, b.x - a.x) };
}

export type Coral = { id: number; kind: Kind; fused: Fused | null; cell: Pt; stage: number; xp: number; cd: number; spent: number; kills: number; aim: number };
export type Enemy = {
  id: number; type: EType; hp: number; maxHp: number; lane: number; d: number; armor: number; speed: number;
  slowT: number; slowK: number; burnT: number; stunT: number; revealed: boolean; x: number; y: number; angle: number; hitT: number;
};
export type Shot = { x: number; y: number; target: number; dmg: number; from: number; angle: number };
export type Fx = { kind: "ring" | "ripple" | "beam" | "spark" | "rosette"; x: number; y: number; x2?: number; y2?: number; r?: number; t: number; life: number };
export type GameEvent =
  | { type: "kill"; enemy: EType; x: number; y: number } | { type: "leak"; enemy: EType } | { type: "grow"; coral: number; stage: number }
  | { type: "waveClear"; wave: number; bonus: number } | { type: "fire"; kind: Kind | Fused; coral: number } | { type: "boss" } | { type: "won" } | { type: "lost" };

export type Game = {
  prep: Prepared; wave: number; inWave: boolean; pearls: number; lives: number; maxLives: number;
  corals: Coral[]; enemies: Enemy[]; shots: Shot[]; fx: Fx[]; echoes: { t: number; coral: number }[];
  queue: { t: number; type: EType; lane: number }[]; time: number; relics: RelicId[]; offer: RelicId[] | null;
  nextId: number; endless: boolean; won: boolean; lost: boolean; events: GameEvent[]; leaked: number; kills: number;
};

export const WAVES = 15;
export const tideFor = (wave: number): "high" | "low" => (wave % 2 === 0 ? "high" : "low");
export const STAGE_XP = [0, 90, 280];
const STAGE_DMG = [0, 1, 1.5, 2.2];

export function newGame(map: MapDef): Game {
  return {
    prep: prepare(map), wave: 0, inWave: false, pearls: 140, lives: 20, maxLives: 20, corals: [], enemies: [], shots: [], fx: [], echoes: [],
    queue: [], time: 0, relics: [], offer: null, nextId: 1, endless: false, won: false, lost: false, events: [], leaked: 0, kills: 0,
  };
}

export function hpScale(g: Game, wave: number) {
  const w = wave - 1;
  return (1 + 0.15 * w + 0.014 * w * w) * g.prep.map.hpMul;
}

export function waveSpawns(wave: number, rand: Rng): EType[] {
  const list: EType[] = [];
  const eels = Math.min(30, 5 + 2 * wave);
  const crabs = wave >= 2 ? Math.floor(wave * 0.7) : 0;
  const rays = wave >= 4 ? Math.floor((wave - 2) * 0.6) : 0;
  for (let i = 0; i < eels; i++) list.push("eel");
  for (let i = 0; i < crabs; i++) list.push("crab");
  for (let i = 0; i < rays; i++) list.push("ray");
  for (let i = list.length - 1; i > 0; i--) { const j = rand.int(0, i); [list[i], list[j]] = [list[j], list[i]]; }
  if (wave % 5 === 0) for (let i = 0; i < Math.floor(wave / 10) + 1; i++) list.push("maw");
  return list;
}

const GAP: Record<EType, number> = { eel: 0.55, crab: 0.9, ray: 0.8, maw: 3 };

export function canCallWave(g: Game) { return !g.inWave && !g.won && !g.lost && !g.offer; }

export function callWave(g: Game, rand: Rng) {
  if (!canCallWave(g)) return;
  g.wave++;
  g.inWave = true;
  const high = tideFor(g.wave) === "high";
  let t = 0.5;
  let alt = 0;
  for (const type of waveSpawns(g.wave, rand)) {
    // At high tide every other rider (and rays first) takes the side channel.
    const lane = high && (type === "ray" || alt++ % 2 === 1) ? 1 : 0;
    g.queue.push({ t: g.time + t, type, lane });
    t += GAP[type];
  }
  if (g.wave % 5 === 0) g.events.push({ type: "boss" });
}

// ---------- player commands ----------
export const coralAt = (g: Game, c: Pt) => g.corals.find((k) => k.cell.x === c.x && k.cell.y === c.y);
export const isSocket = (g: Game, c: Pt) => g.prep.sockets.some((s) => s.x === c.x && s.y === c.y);

export function plant(g: Game, cell: Pt, kind: Kind) {
  const cost = CORALS[kind].cost;
  if (!isSocket(g, cell) || coralAt(g, cell) || g.pearls < cost) return false;
  g.pearls -= cost;
  g.corals.push({ id: g.nextId++, kind, fused: null, cell, stage: 1, xp: 0, cd: 0.2, spent: cost, kills: 0, aim: 0 });
  return true;
}
export const feedCost = (c: Coral) => (c.fused || c.stage >= 3 ? 0 : Math.round(CORALS[c.kind].cost * (c.stage === 1 ? 0.7 : 1.2)));
export function feed(g: Game, id: number) {
  const c = g.corals.find((k) => k.id === id);
  if (!c) return false;
  const cost = feedCost(c);
  if (!cost || g.pearls < cost) return false;
  g.pearls -= cost;
  c.spent += cost;
  c.xp = Math.max(c.xp, STAGE_XP[c.stage]);
  c.stage++;
  g.events.push({ type: "grow", coral: c.id, stage: c.stage });
  return true;
}
export function fusePartner(g: Game, c: Coral) {
  if (c.fused || c.stage < 3) return null;
  return g.corals.find((k) => k !== c && !k.fused && k.kind === c.kind && k.stage >= 3 && Math.abs(k.cell.x - c.cell.x) <= 1 && Math.abs(k.cell.y - c.cell.y) <= 1) ?? null;
}
export function fuse(g: Game, id: number) {
  const c = g.corals.find((k) => k.id === id);
  const p = c && fusePartner(g, c);
  if (!c || !p) return false;
  c.fused = fusedOf(c.kind);
  c.spent += p.spent;
  c.kills += p.kills;
  g.corals = g.corals.filter((k) => k !== p);
  g.events.push({ type: "grow", coral: c.id, stage: 4 });
  return true;
}
export const refund = (c: Coral) => Math.floor(c.spent * 0.6);
export function uproot(g: Game, id: number) {
  const c = g.corals.find((k) => k.id === id);
  if (!c) return false;
  g.pearls += refund(c);
  g.corals = g.corals.filter((k) => k !== c);
  return true;
}
export function takeRelic(g: Game, id: RelicId) {
  if (!g.offer?.includes(id)) return;
  g.relics.push(id);
  g.offer = null;
  if (id === "keel") { g.lives += 10; g.maxLives += 10; }
}

// ---------- stats ----------
export function stats(g: Game, c: Coral) {
  const base = c.fused ? FUSED[c.fused] : CORALS[c.kind];
  const stageMul = c.fused ? 1 : STAGE_DMG[c.stage];
  let dmg = base.dmg * stageMul;
  const lanterns = g.corals.filter((k) => k !== c && (k.kind === "lantern" || k.fused === "crown") && Math.abs(k.cell.x - c.cell.x) <= 1 && Math.abs(k.cell.y - c.cell.y) <= 1).length;
  dmg *= 1 + Math.min(2, lanterns) * 0.2;
  let range = base.range + (c.fused ? 0 : 0.25 * (c.stage - 1));
  if (g.relics.includes("watch")) range *= 1.15;
  return { dmg, range: range * TILE, rate: base.rate };
}

// ---------- simulation ----------
export function step(g: Game, dt: number, rand: Rng) {
  if (g.won || g.lost || g.offer) return;
  g.time += dt;
  const heart = cellCenter(g.prep.map.heart);

  // Spawns.
  while (g.queue.length && g.queue[0].t <= g.time) {
    const q = g.queue.shift()!;
    const def = ENEMIES[q.type];
    const hp = Math.round(def.hp * hpScale(g, g.wave));
    const at = pointAt(g.prep.lanes[q.lane], 0);
    g.enemies.push({ id: g.nextId++, type: q.type, hp, maxHp: hp, lane: q.lane, d: 0, armor: def.armor, speed: def.speed, slowT: 0, slowK: 0, burnT: 0, stunT: 0, revealed: q.type !== "ray", x: at.p.x, y: at.p.y, angle: at.angle, hitT: 0 });
  }

  // Movement.
  for (const e of g.enemies) {
    e.slowT = Math.max(0, e.slowT - dt);
    e.stunT = Math.max(0, e.stunT - dt);
    e.hitT = Math.max(0, e.hitT - dt);
    if (e.burnT > 0) { e.burnT -= dt; e.hp -= 4 * dt; }
    const k = e.stunT > 0 ? 0 : e.slowT > 0 ? 1 - e.slowK : 1;
    e.d += e.speed * TILE * k * dt;
    const at = pointAt(g.prep.lanes[e.lane], e.d);
    e.x = at.p.x; e.y = at.p.y; e.angle = at.angle;
  }
  // Leaks.
  for (const e of g.enemies) {
    if (e.d < g.prep.lanes[e.lane].len || e.hp <= 0) continue;
    const leak = ENEMIES[e.type].leak;
    g.lives -= leak;
    g.leaked += leak;
    e.hp = -Infinity; // removed below without reward
    g.events.push({ type: "leak", enemy: e.type });
    if (g.relics.includes("bell"))
      for (const o of g.enemies) if (Math.hypot(o.x - heart.x, o.y - heart.y) < 3 * TILE) o.stunT = Math.max(o.stunT, 1.2);
  }
  // Rays are seen only near a lantern or a crown.
  const seers = g.corals.filter((c) => c.kind === "lantern" || c.fused === "crown");
  for (const e of g.enemies) {
    if (e.type !== "ray") continue;
    e.revealed = seers.some((c) => { const p = cellCenter(c.cell); return Math.hypot(e.x - p.x, e.y - p.y) <= stats(g, c).range; });
  }

  // Corals.
  for (const c of g.corals) {
    c.cd -= dt;
    if (c.cd > 0) continue;
    const s = stats(g, c);
    const p = cellCenter(c.cell);
    const seesAll = c.kind === "lantern" || c.fused === "crown";
    const inRange = g.enemies.filter((e) => e.hp > 0 && (e.revealed || seesAll) && Math.hypot(e.x - p.x, e.y - p.y) <= s.range).sort((a, b) => b.d - a.d);
    if (!inRange.length) { c.cd = 0.1; continue; }
    c.cd = s.rate;
    const kind = c.fused ?? c.kind;
    c.aim = Math.atan2(inRange[0].y - p.y, inRange[0].x - p.x);
    g.events.push({ type: "fire", kind, coral: c.id });
    if (kind === "needle" || kind === "crown") {
      const n = (kind === "crown" ? 3 : 1) + (g.relics.includes("split") && kind === "needle" ? 1 : 0);
      for (const e of inRange.slice(0, n)) g.shots.push({ x: p.x, y: p.y, target: e.id, dmg: s.dmg, from: c.id, angle: Math.atan2(e.y - p.y, e.x - p.x) });
    } else if (kind === "lantern") {
      const e = inRange[0];
      hit(g, e, s.dmg, c);
      g.fx.push({ kind: "beam", x: p.x, y: p.y, x2: e.x, y2: e.y, t: 0, life: 0.15 });
    } else if (kind === "brain" || kind === "rosette") {
      for (const e of inRange) {
        hit(g, e, s.dmg, c);
        if (kind === "rosette") slow(g, e, 0.5, 1.2);
      }
      g.fx.push({ kind: kind === "rosette" ? "rosette" : "ring", x: p.x, y: p.y, r: s.range, t: 0, life: 0.3 });
      if (kind === "brain" && g.relics.includes("echo")) g.echoes.push({ t: g.time + 0.3, coral: c.id });
    } else if (kind === "fan") {
      for (const e of inRange) { hit(g, e, s.dmg, c); slow(g, e, 0.35 + 0.05 * c.stage, 1.2); }
      g.fx.push({ kind: "ripple", x: p.x, y: p.y, r: s.range, t: 0, life: 0.35 });
    }
  }
  // Echo Conch: a second, weaker pulse.
  for (const ec of g.echoes.filter((x) => x.t <= g.time)) {
    const c = g.corals.find((k) => k.id === ec.coral);
    if (!c) continue;
    const s = stats(g, c);
    const p = cellCenter(c.cell);
    for (const e of g.enemies) if (e.hp > 0 && e.revealed && Math.hypot(e.x - p.x, e.y - p.y) <= s.range) hit(g, e, s.dmg * 0.5, c);
    g.fx.push({ kind: "ring", x: p.x, y: p.y, r: s.range * 0.8, t: 0, life: 0.25 });
  }
  g.echoes = g.echoes.filter((x) => x.t > g.time);

  // Needles home in.
  const speed = 14 * TILE;
  for (const sh of g.shots) {
    const e = g.enemies.find((x) => x.id === sh.target && x.hp > 0);
    if (!e) { sh.dmg = 0; continue; }
    const dx = e.x - sh.x, dy = e.y - sh.y;
    const dist = Math.hypot(dx, dy);
    sh.angle = Math.atan2(dy, dx);
    if (dist <= speed * dt + 10) {
      const c = g.corals.find((k) => k.id === sh.from);
      hit(g, e, sh.dmg, c ?? null);
      g.fx.push({ kind: "spark", x: e.x, y: e.y, t: 0, life: 0.12 });
      sh.dmg = 0;
    } else { sh.x += (dx / dist) * speed * dt; sh.y += (dy / dist) * speed * dt; }
  }
  g.shots = g.shots.filter((s) => s.dmg > 0);

  // Deaths.
  for (const e of g.enemies) {
    if (e.hp > 0 || e.hp === -Infinity) continue;
    const pay = Math.round(ENEMIES[e.type].reward * (g.relics.includes("pearl") ? 1.25 : 1));
    g.pearls += pay;
    g.kills++;
    g.events.push({ type: "kill", enemy: e.type, x: e.x, y: e.y });
  }
  g.enemies = g.enemies.filter((e) => e.hp > 0);

  for (const f of g.fx) f.t += dt;
  g.fx = g.fx.filter((f) => f.t < f.life);

  if (g.lives <= 0) { g.lives = 0; g.lost = true; g.events.push({ type: "lost" }); return; }
  if (g.inWave && !g.queue.length && !g.enemies.length) {
    g.inWave = false;
    const bonus = 10 + 3 * g.wave;
    g.pearls += bonus;
    g.events.push({ type: "waveClear", wave: g.wave, bonus });
    if (g.wave === WAVES && !g.endless) { g.won = true; g.events.push({ type: "won" }); return; }
    if (g.wave % 5 === 0) {
      const pool = RELIC_IDS.filter((r) => !g.relics.includes(r));
      const offer: RelicId[] = [];
      while (offer.length < 3 && pool.length) offer.push(pool.splice(rand.int(0, pool.length - 1), 1)[0]);
      if (offer.length) g.offer = offer;
    }
  }
}

function slow(g: Game, e: Enemy, k: number, dur: number) {
  const knot = g.relics.includes("knot");
  const kk = Math.min(0.75, k + (knot ? 0.15 : 0));
  if (kk >= e.slowK || e.slowT <= 0) e.slowK = kk;
  e.slowT = Math.max(e.slowT, dur * (knot ? 2 : 1));
}

function hit(g: Game, e: Enemy, dmg: number, c: Coral | null) {
  if (e.hp <= 0) return;
  const armor = e.armor * (g.relics.includes("salt") ? 0.5 : 1);
  const eff = Math.max(dmg * 0.25, dmg - armor);
  e.hp -= eff;
  e.hitT = 0.1;
  if (g.relics.includes("ember")) e.burnT = 2;
  if (!c) return;
  c.xp += eff * 0.6;
  if (e.hp <= 0) { c.kills++; c.xp += 8; }
  if (!c.fused && c.stage < 3 && c.xp >= STAGE_XP[c.stage]) {
    c.stage++;
    g.events.push({ type: "grow", coral: c.id, stage: c.stage });
  }
}
