// Lantern Dive — a Reef Original.
// One-touch descent: tap to turn, hold to dive faster. Your lantern is your fuel.
import { Stage, runLoop, rng, dailySeed, save, Sound, loadImages, clamp, prefersReducedMotion, type Rng } from "@shared/engine";
import { reef } from "@shared/reef";
import "@shared/ui.css";

const GAME = "lantern-dive";
const VERSION = "1.1.1";
const W = 540;
const H = 960;
const WALL = 28;
const PIP_R = 19;

// ---------- art ----------
const spriteUrls = import.meta.glob("../art/sprites/*.svg", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const paintUrls = import.meta.glob("../art/web/*.webp", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const byName = (urls: Record<string, string>) =>
  Object.fromEntries(Object.entries(urls).map(([p, u]) => [p.split("/").pop()!.replace(/\.\w+$/, ""), u]));
const SPR = byName(spriteUrls);
const PAINT = byName(paintUrls);

type Img = HTMLImageElement | null;
let art: Record<string, Img> = {};
const zoneArt: Img[] = [null, null, null, null];
let titleArt: Img = null;

// ---------- zones ----------
const ZONES = [
  { name: "Kelp Shelf", dark: 0.62, tint: "#0d2a2c", key: ["kelp", "shelf", "zone-1", "zone1"] },
  { name: "Wreck Field", dark: 0.78, tint: "#121e2b", key: ["wreck", "zone-2", "zone2"] },
  { name: "Lantern Ruins", dark: 0.88, tint: "#151a2e", key: ["ruin", "zone-3", "zone3"] },
  { name: "The Abyss", dark: 0.95, tint: "#070b18", key: ["abyss", "zone-4", "zone4"] },
] as const;
const ZONE_M = 250;
const zoneOf = (m: number) => Math.min(3, Math.floor(m / ZONE_M));

// ---------- saves ----------
type Upg = { lantern: number; efficiency: number; magnet: number };
const store = save("lantern-dive", {
  best: 0, bank: 0, daily: { date: 0, best: 0 },
  upg: { lantern: 0, efficiency: 0, magnet: 0 } as Upg,
  supplies: { shield: 0, headstart: 0 },
  sound: true, music: true, reducedMotion: prefersReducedMotion(), bright: false,
});

const UPGRADES: { id: keyof Upg; name: string; desc: string; cost: number[] }[] = [
  { id: "lantern", name: "Bigger lantern", desc: "More light when full.", cost: [30, 70, 140] },
  { id: "efficiency", name: "Lamp oil", desc: "Light fades more slowly.", cost: [40, 90, 170] },
  { id: "magnet", name: "Pearl lure", desc: "Pulls nearby pearls to you.", cost: [25, 60, 120] },
];
const SUPPLIES = [
  { id: "shield" as const, name: "Bubble shield", desc: "Survive one crash. Used up on your next dive.", cost: 20 },
  { id: "headstart" as const, name: "Head start", desc: "Begin at 250 m. Used up on your next dive.", cost: 35 },
];

// ---------- world ----------
type Ledge = { kind: "ledge"; y: number; h: number; gapX: number; gapW: number; spireUp: number | null; spireDown: number | null; chain: { x: number; len: number; phase: number; amp: number } | null; passed?: boolean };
type Beam = { kind: "beam"; y: number; x: number; w: number; vx: number; passed?: boolean };
type Jelly = { kind: "jelly"; y: number; x: number; vx: number; phase: number; cool: number };
type Lure = { kind: "lure"; y: number; x: number; side: -1 | 1 };
type Current = { kind: "current"; y: number; h: number; force: number };
type Thing = Ledge | Beam | Jelly | Lure | Current;
type Pearl = { x: number; y: number; taken: boolean; t: number };
type Particle = { x: number; y: number; vx: number; vy: number; life: number; max: number; kind: "bubble" | "spark" };

type Run = {
  rand: Rng; daily: boolean;
  x: number; y: number; vx: number; dir: 1 | -1; diving: boolean;
  light: number; lightMax: number; drain: number; magnet: number;
  pearls: number; shield: boolean; invuln: number; stun: number;
  things: Thing[]; pearlList: Pearl[]; parts: Particle[];
  nextY: number; lastGap: number; t: number; zone: number; anim: number; shake: number; startY: number;
  dark: number; warned: boolean; combo: number; comboT: number; brushes: number; bestAtStart: number; passedBest: boolean;
  floats: { x: number; y: number; text: string; t: number; color: string }[]; banner: { text: string; sub: string; t: number } | null;
};

let run: Run | null = null;
let mode: "menu" | "play" | "paused" | "over" = "menu";
let held = false;

// ---------- setup ----------
const host = document.getElementById("game")!;
const stage = new Stage(host, W, H);
const sound = new Sound();
const $m = (id: string) => document.getElementById(id) as HTMLInputElement;
sound.setMuted(!store.get().sound);
sound.musicOn = store.get().music;
sound.playMusic({ root: 110, scale: [0, 2, 3, 5, 7, 8, 10], chords: [[0, 2, 4], [5, 7, 9], [3, 5, 7], [4, 6, 8]], bpm: 62, rest: 0.55, brightness: 900 });
$m("optMusic").checked = store.get().music;
$m("optMusic").addEventListener("change", () => { const on = $m("optMusic").checked; store.set({ ...store.get(), music: on }); sound.setMusic(on); });
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

function newRun(daily: boolean): Run {
  const s = store.get();
  const seed = daily ? dailySeed() * 7 + 13 : (Math.random() * 2 ** 31) | 0;
  const headstart = !daily && s.supplies.headstart > 0;
  const shield = s.supplies.shield > 0;
  // Supplies are used up when the dive starts.
  store.set({ ...s, supplies: { shield: shield ? s.supplies.shield - 1 : s.supplies.shield, headstart: headstart ? s.supplies.headstart - 1 : s.supplies.headstart } });
  const startY = headstart ? ZONE_M * 10 : 0;
  const lightMax = 180 + 35 * s.upg.lantern;
  return {
    rand: rng(seed), daily,
    x: W / 2, y: startY, vx: 0, dir: 1, diving: false,
    light: lightMax, lightMax, drain: 13 * (1 - 0.17 * s.upg.efficiency), magnet: s.upg.magnet ? 50 + 30 * s.upg.magnet : 0,
    pearls: 0, shield, invuln: 0, stun: 0,
    things: [], pearlList: [], parts: [],
    nextY: startY + 520, lastGap: W / 2, t: 0, zone: zoneOf(startY / 10), anim: 0, shake: 0, startY,
    dark: 0, warned: false, combo: 0, comboT: 0, brushes: 0, bestAtStart: s.best, passedBest: s.best <= 0, floats: [],
    banner: { text: ZONES[zoneOf(startY / 10)].name, sub: daily ? "Daily Dive" : headstart ? "Headstart: 1000 m" : "Hold to dive · tap to turn", t: 0 },
  };
}

// ---------- generation ----------
function spawnChunk(r: Run) {
  const R = r.rand;
  const m = r.nextY / 10;
  const z = zoneOf(m);
  const spacing = Math.max(230, 310 - z * 22 - Math.min(40, m / 30));
  const y = r.nextY;
  const roll = R.next();
  const weights = [
    { ledge: 0.66, beam: 0, jelly: 0.17, lure: 0, current: 0.17 },
    { ledge: 0.46, beam: 0.24, jelly: 0.15, lure: 0, current: 0.15 },
    { ledge: 0.42, beam: 0.18, jelly: 0.2, lure: 0.1, current: 0.1 },
    { ledge: 0.36, beam: 0.14, jelly: 0.28, lure: 0.16, current: 0.06 },
  ][z];
  let acc = 0;
  let kind: keyof typeof weights = "ledge";
  for (const k of Object.keys(weights) as (keyof typeof weights)[]) {
    acc += weights[k];
    if (roll < acc) { kind = k; break; }
  }

  // Keep every gap reachable from the last one.
  const gapW = Math.max(150, 240 - z * 22 - Math.min(40, m / 25));
  const maxShift = 250;
  const gapX = clamp(r.lastGap + R.range(-maxShift, maxShift), WALL + gapW / 2 + 6, W - WALL - gapW / 2 - 6);

  if (kind === "ledge") {
    const h = R.range(40, 62);
    const ledge: Ledge = { kind: "ledge", y, h, gapX, gapW, spireUp: null, spireDown: null, chain: null };
    const sideX = () => (R.chance(0.5) ? R.range(WALL + 30, gapX - gapW / 2 - 40) : R.range(gapX + gapW / 2 + 40, W - WALL - 30));
    if (z >= 1 && R.chance(0.35) && gapX - gapW / 2 - WALL > 90) ledge.spireUp = sideX();
    if (R.chance(0.3)) ledge.spireDown = sideX();
    if (z >= 1 && R.chance(0.28)) ledge.chain = { x: gapX + R.range(-gapW * 0.25, gapW * 0.25), len: R.range(110, 160), phase: R.range(0, 6.28), amp: R.range(0.45, 0.75) };
    // Clamp decorations inside their side of the shelf.
    if (ledge.spireUp !== null && Math.abs(ledge.spireUp - gapX) < gapW / 2 + 30) ledge.spireUp = null;
    if (ledge.spireDown !== null && Math.abs(ledge.spireDown - gapX) < gapW / 2 + 30) ledge.spireDown = null;
    r.things.push(ledge);
    r.pearlList.push({ x: gapX, y: y + h / 2, taken: false, t: 0 });
    r.lastGap = gapX;
  } else if (kind === "beam") {
    const w = R.range(130, 180);
    r.things.push({ kind: "beam", y, x: R.range(WALL, W - WALL - w), w, vx: R.pick([-1, 1]) * R.range(70, 120 + z * 20) });
  } else if (kind === "jelly") {
    const n = z >= 3 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      r.things.push({ kind: "jelly", y: y + i * 70, x: R.range(WALL + 40, W - WALL - 40), vx: R.pick([-1, 1]) * R.range(40, 90), phase: R.range(0, 6.28), cool: 0 });
    }
  } else if (kind === "lure") {
    const side: -1 | 1 = R.chance(0.5) ? -1 : 1;
    r.things.push({ kind: "lure", y, x: side < 0 ? WALL + 70 : W - WALL - 70, side });
    // A real pearl on the opposite side, so there's a choice to read.
    r.pearlList.push({ x: side < 0 ? W - WALL - 90 : WALL + 90, y: y - 10, taken: false, t: 0 });
  } else {
    r.things.push({ kind: "current", y, h: 130, force: R.pick([-1, 1]) * R.range(260, 360 + z * 40) });
  }

  // A short trail of pearls between chunks now and then.
  if (R.chance(0.45)) {
    const tx = clamp(r.lastGap + R.range(-120, 120), WALL + 40, W - WALL - 40);
    for (let i = 0; i < 3; i++) r.pearlList.push({ x: tx + Math.sin(i) * 26, y: y + spacing * 0.5 + i * 34, taken: false, t: 0 });
  }
  r.nextY += spacing;
}

// ---------- collisions ----------
function circleRect(cx: number, cy: number, cr: number, x: number, y: number, w: number, h: number) {
  const nx = clamp(cx, x, x + w);
  const ny = clamp(cy, y, y + h);
  return (cx - nx) ** 2 + (cy - ny) ** 2 < cr * cr;
}
const near = (ax: number, ay: number, bx: number, by: number, d: number) => (ax - bx) ** 2 + (ay - by) ** 2 < d * d;

function chainEnd(l: Ledge, t: number) {
  const c = l.chain!;
  const a = Math.sin(t * 1.6 + c.phase) * c.amp;
  return { x: c.x + Math.sin(a) * c.len, y: l.y + l.h + Math.cos(a) * c.len, a };
}

/** Returns "kill", "sting" or null for Pip at (x, y). */
function hit(r: Run): "kill" | "sting" | null {
  const { x, y } = r;
  for (const t of r.things) {
    if (Math.abs(t.y - y) > 260) continue;
    if (t.kind === "ledge") {
      const left = t.gapX - t.gapW / 2;
      const right = t.gapX + t.gapW / 2;
      if (circleRect(x, y, PIP_R, 0, t.y, left, t.h) || circleRect(x, y, PIP_R, right, t.y, W - right, t.h)) return "kill";
      if (t.spireUp !== null && circleRect(x, y, PIP_R - 4, t.spireUp - 14, t.y - 70, 28, 70)) return "kill";
      if (t.spireDown !== null && circleRect(x, y, PIP_R - 4, t.spireDown - 14, t.y + t.h, 28, 72)) return "kill";
      if (t.chain) {
        const e = chainEnd(t, r.t);
        if (near(x, y, e.x, e.y, PIP_R + 14)) return "kill";
      }
    } else if (t.kind === "beam") {
      if (circleRect(x, y, PIP_R - 2, t.x, t.y, t.w, 26)) return "kill";
    } else if (t.kind === "jelly") {
      if (t.cool <= 0 && near(x, y, t.x, t.y, PIP_R + 20)) { t.cool = 1.2; return "sting"; }
    } else if (t.kind === "lure") {
      if (near(x, y, t.x + t.side * -6, t.y - 34, PIP_R + 12)) return "kill";
    }
  }
  return null;
}

// ---------- simulation ----------
function step(dt: number) {
  if (mode !== "play" || !run) return;
  const r = run;
  r.t += dt;
  const m = r.y / 10;
  const z = zoneOf(m);
  if (z !== r.zone) {
    r.zone = z;
    r.banner = { text: ZONES[z].name, sub: `${z * ZONE_M} m`, t: 0 };
    reef.achieve(GAME, ["", "wreck-field", "lantern-ruins", "the-abyss"][z]);
    sound.tone(196, 0.7, "sine", 0.3, 294);
  }

  // Descent speeds up with depth; holding dives faster.
  const base = 130 + Math.min(110, m * 0.12);
  const dive = r.diving && r.stun <= 0 ? 1.75 : 1;
  r.y += base * dive * dt;

  // Horizontal swim toward the facing direction (no control while stung).
  const target = r.stun > 0 ? 0 : r.dir * 250;
  r.vx += (target - r.vx) * Math.min(1, dt * (r.stun > 0 ? 2 : 6));
  for (const t of r.things) {
    if (t.kind === "current" && r.y > t.y && r.y < t.y + t.h) r.vx += t.force * dt;
    if (t.kind === "lure" && near(r.x, r.y, t.x, t.y - 34, 150)) r.vx += -t.side * 90 * dt;
  }
  r.x += r.vx * dt;
  if (r.x < WALL + PIP_R) { r.x = WALL + PIP_R; r.vx = Math.abs(r.vx) * 0.4; r.dir = 1; }
  if (r.x > W - WALL - PIP_R) { r.x = W - WALL - PIP_R; r.vx = -Math.abs(r.vx) * 0.4; r.dir = -1; }

  r.stun = Math.max(0, r.stun - dt);
  r.invuln = Math.max(0, r.invuln - dt);
  r.shake = Math.max(0, r.shake - dt * 3);
  r.anim += dt * (r.diving ? 14 : 9);
  r.light = Math.max(0, r.light - r.drain * (1 + m / 600) * dt * (r.diving ? 1.25 : 1));
  r.comboT = Math.max(0, r.comboT - dt);
  if (r.comboT <= 0) r.combo = 0;
  if (r.banner) { r.banner.t += dt; if (r.banner.t > 3) r.banner = null; }
  for (const f of r.floats) { f.t += dt; f.y -= 40 * dt; }
  r.floats = r.floats.filter((f) => f.t < 1);
  // The lantern is fuel: at zero, the dark closes in.
  if (!r.warned && r.light < r.lightMax * 0.22) { r.warned = true; toast("Your lantern is fading. Grab pearls!"); }
  if (r.light <= 0) {
    const before = r.dark;
    r.dark += dt;
    if (Math.floor(before * 2) !== Math.floor(r.dark * 2)) sound.tone(70, 0.18, "sine", 0.5, 50);
    if (r.dark >= 2.5) { die(r, "dark"); return; }
  } else r.dark = 0;
  // Record line.
  if (!r.passedBest && r.y / 10 > r.bestAtStart) {
    r.passedBest = true;
    if (r.bestAtStart > 0) reef.achieve(GAME, "new-record");
    r.floats.push({ x: r.x, y: r.y - 40, text: "New record!", t: 0, color: "#c9a45c" });
    [523, 659, 784].forEach((f, i) => setTimeout(() => sound.tone(f, 0.2, "triangle", 0.3), i * 90));
  }

  // Moving hazards.
  for (const t of r.things) {
    if (t.kind === "beam") {
      t.x += t.vx * dt;
      if (t.x < WALL) { t.x = WALL; t.vx = Math.abs(t.vx); }
      if (t.x + t.w > W - WALL) { t.x = W - WALL - t.w; t.vx = -Math.abs(t.vx); }
    } else if (t.kind === "jelly") {
      t.x += t.vx * dt;
      t.y += Math.sin(r.t * 2 + t.phase) * 12 * dt;
      if (t.x < WALL + 30 || t.x > W - WALL - 30) t.vx = -t.vx;
      t.cool = Math.max(0, t.cool - dt);
    }
  }

  // Pearls (with the magnet upgrade pulling them in).
  for (const p of r.pearlList) {
    if (p.taken) continue;
    p.t += dt;
    if (r.magnet && near(p.x, p.y, r.x, r.y, r.magnet)) {
      p.x += (r.x - p.x) * dt * 5;
      p.y += (r.y - p.y) * dt * 5;
    }
    if (near(p.x, p.y, r.x, r.y, PIP_R + 16)) {
      p.taken = true;
      r.pearls++;
      r.combo = r.comboT > 0 ? r.combo + 1 : 1;
      r.comboT = 1.6;
      if (r.combo >= 6) reef.achieve(GAME, "pearl-chain");
      r.light = Math.min(r.lightMax, r.light + 22 + 5 * Math.min(5, r.combo - 1));
      if (r.combo >= 3 && r.combo % 3 === 0) { r.pearls++; r.floats.push({ x: p.x, y: p.y - 20, text: `Chain ×${r.combo}  +1`, t: 0, color: "#ffd27a" }); }
      else if (r.combo >= 2) r.floats.push({ x: p.x, y: p.y - 20, text: `×${r.combo}`, t: 0, color: "#bfe0ff" });
      sound.tone(880 * 2 ** (Math.min(6, r.combo - 1) / 12), 0.16, "sine", 0.35, 1320 * 2 ** (Math.min(6, r.combo - 1) / 12));
      for (let i = 0; i < 8; i++) r.parts.push({ x: p.x, y: p.y, vx: Math.cos(i) * 80, vy: Math.sin(i) * 80, life: 0.5, max: 0.5, kind: "spark" });
    }
  }

  // Bubbles.
  if (Math.random() < dt * (r.diving ? 18 : 8)) r.parts.push({ x: r.x - r.dir * 26, y: r.y - 6, vx: (Math.random() - 0.5) * 20, vy: -60 - Math.random() * 40, life: 1.2, max: 1.2, kind: "bubble" });
  for (const p of r.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  r.parts = r.parts.filter((p) => p.life > 0);

  // Spawn ahead, forget what's far behind.
  while (r.nextY < r.y + H) spawnChunk(r);
  const cut = r.y - H;
  r.things = r.things.filter((t) => t.y > cut);
  r.pearlList = r.pearlList.filter((p) => p.y > cut && !p.taken);

  // Near misses: skimming past a shelf edge or a beam feeds the lantern a little.
  for (const t of r.things) {
    if ((t.kind !== "ledge" && t.kind !== "beam") || t.passed) continue;
    const mid = t.kind === "ledge" ? t.y + t.h / 2 : t.y + 13;
    if (r.y < mid) continue;
    t.passed = true;
    const gap = t.kind === "ledge" ? Math.min(Math.abs(r.x - (t.gapX - t.gapW / 2)), Math.abs(t.gapX + t.gapW / 2 - r.x)) : Math.min(Math.abs(r.x - t.x), Math.abs(r.x - (t.x + t.w)));
    if (gap < PIP_R + 16) {
      r.brushes++;
      if (r.brushes >= 10) reef.achieve(GAME, "close-calls");
      r.light = Math.min(r.lightMax, r.light + 12);
      r.floats.push({ x: r.x, y: r.y - 30, text: "Close!", t: 0, color: "#5fd3c6" });
      sound.tone(1200, 0.08, "triangle", 0.2, 1600);
    }
  }

  // Collisions.
  const h = r.invuln > 0 ? null : hit(r);
  if (h === "sting") {
    r.stun = 0.7;
    r.light = Math.max(0, r.light - 25);
    r.shake = 0.5;
    sound.tone(320, 0.25, "sawtooth", 0.18, 110);
  } else if (h === "kill") {
    if (r.shield) {
      r.shield = false;
      r.invuln = 1.4;
      r.shake = 1;
      sound.noise(0.25, 1600, 0.4);
      toast("Shield popped!");
    } else {
      die(r);
    }
  }
  updateHud(r);
}

function die(r: Run, cause: "hit" | "dark" = "hit") {
  mode = "over";
  r.shake = 1;
  sound.noise(0.45, 420, 0.7);
  const depth = Math.floor(r.y / 10);
  const s = store.get();
  if (depth >= 100) reef.achieve(GAME, "first-plaque");
  if (r.daily) reef.achieve(GAME, "daily-dive");
  const best = Math.max(s.best, depth);
  const today = dailySeed();
  const daily = r.daily ? { date: today, best: Math.max(s.daily.date === today ? s.daily.best : 0, depth) } : s.daily;
  store.set({ ...s, best, bank: s.bank + r.pearls, daily });
  $("overTitle").textContent = depth >= s.best && depth > 0 ? "New deepest dive!" : cause === "dark" ? "The lantern went out" : "The lantern dims";
  $("overSub").textContent = `${ZONES[zoneOf(depth)].name}${r.daily ? " · Daily Dive" : ""}${r.brushes ? ` · ${r.brushes} close call${r.brushes === 1 ? "" : "s"}` : ""}`;
  $("overDepth").textContent = `${depth} m`;
  $("overPearls").textContent = String(r.pearls);
  $("overBest").textContent = `${best} m`;
  $("feedback").hidden = !reef.connected;
  reef.send({ type: "score", game: GAME, mode: r.daily ? `daily-${dailySeed()}` : "dive", value: depth, label: `${depth} m` });
  setTimeout(() => show("over"), 650);
}

// ---------- drawing ----------
function drawImg(img: Img, x: number, y: number, w: number, h: number, angle = 0, flip = false, alpha = 1) {
  if (!img) return;
  const c = stage.ctx;
  c.save();
  c.globalAlpha = alpha;
  c.translate(x, y);
  if (angle) c.rotate(angle);
  if (flip) c.scale(-1, 1);
  c.drawImage(img, -w / 2, -h / 2, w, h);
  c.restore();
}

function drawBackdrop(depthM: number) {
  const c = stage.ctx;
  const { w, h } = stage.screen();
  c.fillStyle = "#05080e";
  c.fillRect(0, 0, w, h);
  // Cross-fade the painted zone backdrops as Pip passes between zones.
  const f = depthM / ZONE_M;
  const z = Math.min(3, Math.floor(f));
  const blend = z < 3 ? clamp((f - z - 0.85) / 0.15, 0, 1) : 0;
  // The menu shows the title painting; dives show the zone painting.
  const layers: [Img, number][] = [[run ? zoneArt[z] : titleArt ?? zoneArt[0], 1 - blend]];
  if (blend > 0) layers.push([zoneArt[z + 1], blend]);
  for (const [img, a] of layers) {
    if (!img || a <= 0) continue;
    const sc = Math.max(w / img.width, h / img.height) * 1.08;
    const iw = img.width * sc, ih = img.height * sc;
    const drift = store.get().reducedMotion ? 0 : ((depthM * 0.6) % 40) - 20;
    c.globalAlpha = a;
    c.drawImage(img, (w - iw) / 2, (h - ih) / 2 - drift, iw, ih);
  }
  c.globalAlpha = 1;
  if (!zoneArt[z]) {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, ZONES[z].tint);
    g.addColorStop(1, "#03060c");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }
}

function drawLedge(t: Ledge, time: number) {
  const c = stage.ctx;
  const left = t.gapX - t.gapW / 2;
  const right = t.gapX + t.gapW / 2;
  const g = c.createLinearGradient(0, t.y, 0, t.y + t.h);
  g.addColorStop(0, "#7d909c");
  g.addColorStop(0.35, "#4d6070");
  g.addColorStop(1, "#1d2936");
  c.fillStyle = g;
  c.strokeStyle = "#0f1d2a";
  c.lineWidth = 2;
  for (const [x0, x1, tipRight] of [[0, left, true], [right, W, false]] as const) {
    c.beginPath();
    // Jagged top and bottom edges (fixed pattern, so they don't flicker), with a
    // pointed tip on the side facing the gap.
    const n = Math.max(2, Math.floor((x1 - x0) / 34));
    const mid = t.y + t.h * 0.5;
    c.moveTo(x0, t.y + 7);
    for (let i = 1; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; c.lineTo(x, t.y + (i % 2 ? 0 : 7)); }
    if (tipRight) c.lineTo(x1 + 10, mid);
    for (let i = n; i >= 0; i--) { const x = x0 + ((x1 - x0) * i) / n; c.lineTo(x, t.y + t.h - (i % 2 ? 0 : 8)); }
    if (!tipRight) c.lineTo(x0 - 10, mid);
    c.closePath();
    c.fill();
    c.stroke();
    // Silver rim light on top.
    c.strokeStyle = "rgba(170,195,210,.55)";
    c.beginPath();
    c.moveTo(x0 + 4, t.y + 4);
    c.lineTo(x1 - 4, t.y + 4);
    c.stroke();
    c.strokeStyle = "#0f1d2a";
  }
  if (t.spireUp !== null) drawImg(art["spire-bottom"], t.spireUp, t.y - 34, 52, 78);
  if (t.spireDown !== null) drawImg(art["spire-top"], t.spireDown, t.y + t.h + 34, 52, 78);
  if (t.chain) {
    const e = chainEnd(t, time);
    const links = Math.floor(t.chain.len / 22);
    for (let i = 0; i < links; i++) {
      const k = (i + 0.5) / links;
      drawImg(art["chain-link"], t.chain.x + (e.x - t.chain.x) * k, t.y + t.h + (e.y - t.y - t.h) * k, 14, 22, -e.a + (i % 2 ? 1.57 : 0));
    }
    // Weight at the end of the chain.
    c.fillStyle = "#3a4856";
    c.beginPath();
    c.arc(e.x, e.y, 14, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "rgba(170,195,210,.6)";
    c.stroke();
  }
}

function drawWalls(camY: number) {
  const tile = art["spire-edge"];
  const c = stage.ctx;
  const th = 64;
  const start = Math.floor(camY / th) * th;
  for (let y = start; y < camY + H + th; y += th) {
    if (tile) {
      c.drawImage(tile, 0, y - camY, WALL + 4, th);
      c.save();
      c.translate(W, y - camY);
      c.scale(-1, 1);
      c.drawImage(tile, 0, 0, WALL + 4, th);
      c.restore();
    } else {
      c.fillStyle = "#26333f";
      c.fillRect(0, y - camY, WALL, th);
      c.fillRect(W - WALL, y - camY, WALL, th);
    }
  }
}

function drawWorld() {
  const c = stage.ctx;
  const r = run;
  const depthM = r ? r.y / 10 : 0;
  drawBackdrop(depthM);
  stage.begin();
  c.save();
  c.beginPath();
  c.rect(0, 0, W, H);
  c.clip();
  // Soft column so the play area reads against the painting.
  c.fillStyle = "rgba(4,9,16,.38)";
  c.fillRect(0, 0, W, H);

  if (!r) {
    drawWalls(0);
    drawImg(art["pip-swim-1"], W / 2, H * 0.42, 132, 88, Math.sin(performance.now() / 600) * 0.08);
    c.restore();
    return;
  }

  const shake = store.get().reducedMotion ? 0 : r.shake * 6;
  const camY = r.y - H * 0.32;
  c.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  drawWalls(camY);
  c.translate(0, -camY);

  // Depth plaques every 100 m, and a brass line at your record.
  c.font = "700 13px system-ui, sans-serif";
  for (let m = Math.ceil(camY / 1000) * 100; m * 10 < camY + H; m += 100) {
    if (m <= 0) continue;
    const y = m * 10;
    c.fillStyle = "rgba(201,164,92,.18)";
    c.fillRect(WALL, y - 1, 22, 2);
    c.fillRect(W - WALL - 22, y - 1, 22, 2);
    c.fillStyle = "rgba(233,228,216,.55)";
    c.textAlign = "left";
    c.fillText(`${m} m`, WALL + 6, y - 6);
  }
  if (r.bestAtStart > 0 && r.bestAtStart * 10 > camY - 20 && r.bestAtStart * 10 < camY + H + 20) {
    const y = r.bestAtStart * 10;
    c.setLineDash([12, 8]);
    c.strokeStyle = "rgba(201,164,92,.85)";
    c.lineWidth = 2;
    c.beginPath(); c.moveTo(WALL, y); c.lineTo(W - WALL, y); c.stroke();
    c.setLineDash([]);
    c.fillStyle = "#c9a45c";
    c.textAlign = "right";
    c.fillText(`BEST ${r.bestAtStart} m`, W - WALL - 8, y - 7);
  }

  // Currents: flowing arrows.
  for (const t of r.things) {
    if (t.kind !== "current") continue;
    c.globalAlpha = 0.5;
    for (let i = 0; i < 4; i++) {
      const off = ((r.t * Math.sign(t.force) * 120 + i * 140) % (W + 100)) - 50;
      const x = t.force > 0 ? off : W - off;
      drawImg(art["current-stream"], x, t.y + 20 + i * 28, 90, 32, 0, t.force < 0);
    }
    c.globalAlpha = 1;
  }
  for (const t of r.things) {
    if (t.kind === "ledge") drawLedge(t, r.t);
    else if (t.kind === "beam") drawImg(art["wreck-beam"], t.x + t.w / 2, t.y + 13, t.w, 34);
    else if (t.kind === "jelly") drawImg(art[`jellyfish-${1 + (Math.floor(r.t * 5 + t.phase) % 3)}`], t.x, t.y, 52, 62);
    else if (t.kind === "lure") {
      // Rock the lure grows from.
      c.fillStyle = "#26333f";
      c.beginPath();
      c.ellipse(t.side < 0 ? WALL : W - WALL, t.y + 20, 60, 34, 0, 0, Math.PI * 2);
      c.fill();
    }
  }

  // Pip.
  const frame = r.stun > 0 ? "pip-hurt-1" : r.diving ? `pip-swim-${1 + (Math.floor(r.anim) % 4)}` : `pip-sink-${1 + (Math.floor(r.anim / 3) % 2)}`;
  const tilt = clamp(r.vx / 250, -1, 1) * 0.2 + (r.diving ? 0.45 : 0.25) * r.dir;
  const blink = r.invuln > 0 && Math.floor(r.invuln * 12) % 2 === 0;
  if (!blink) drawImg(art[frame] ?? art["pip-swim-1"], r.x, r.y, 108, 72, tilt, r.dir < 0);
  if (r.shield) {
    c.strokeStyle = "rgba(140,220,255,.75)";
    c.lineWidth = 2.5;
    c.beginPath();
    c.arc(r.x, r.y, 46, 0, Math.PI * 2);
    c.stroke();
  }
  for (const p of r.parts) {
    if (p.kind !== "bubble") continue;
    c.globalAlpha = p.life / p.max;
    c.strokeStyle = "rgba(200,230,255,.8)";
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(p.x, p.y, 3, 0, Math.PI * 2);
    c.stroke();
  }
  c.globalAlpha = 1;

  // Darkness: everything outside the lantern's reach fades into the trench.
  const lx = r.x + r.dir * 26;
  const ly = r.y + 16;
  const amb = Math.max(0.35, ZONES[r.zone].dark - (store.get().bright ? 0.25 : 0));
  const rad = Math.max(4, r.light);
  const g = c.createRadialGradient(lx, ly, rad * 0.15, lx, ly, rad);
  g.addColorStop(0, "rgba(3,6,12,0)");
  g.addColorStop(0.65, `rgba(3,6,12,${amb * 0.45})`);
  g.addColorStop(1, `rgba(3,6,12,${amb})`);
  c.fillStyle = g;
  c.fillRect(0, camY - 50, W, H + 100);
  // Warm lamp glow.
  c.globalCompositeOperation = "lighter";
  const warm = c.createRadialGradient(lx, ly, 0, lx, ly, rad * 0.55);
  warm.addColorStop(0, "rgba(255,170,80,.22)");
  warm.addColorStop(1, "rgba(255,170,80,0)");
  c.fillStyle = warm;
  c.fillRect(lx - rad, ly - rad, rad * 2, rad * 2);

  // Things that glow are visible in the dark: pearls, lures, and abyss jellies.
  for (const p of r.pearlList) if (!p.taken) drawImg(art["glow-pearl"], p.x, p.y + Math.sin(p.t * 3) * 3, 34, 34);
  c.globalCompositeOperation = "source-over";
  for (const t of r.things) {
    if (t.kind === "lure") drawImg(art["angler-lure"], t.x, t.y - 20, 54, 72, 0, t.side > 0);
    if (t.kind === "jelly" && r.zone >= 2) drawImg(art[`jellyfish-${1 + (Math.floor(r.t * 5 + t.phase) % 3)}`], t.x, t.y, 52, 62, 0, false, 0.35);
  }
  for (const p of r.parts) {
    if (p.kind !== "spark") continue;
    c.globalAlpha = p.life / p.max;
    c.fillStyle = "#bfe0ff";
    c.fillRect(p.x - 2, p.y - 2, 4, 4);
  }
  c.font = "800 18px system-ui, sans-serif";
  c.textAlign = "center";
  for (const f of r.floats) {
    c.globalAlpha = 1 - f.t;
    c.fillStyle = f.color;
    c.strokeStyle = "rgba(3,6,12,.8)";
    c.lineWidth = 4;
    c.strokeText(f.text, f.x, f.y);
    c.fillText(f.text, f.x, f.y);
  }
  c.globalAlpha = 1;
  c.restore();

  // Lantern out: the edges close in and pulse.
  if (r.dark > 0) {
    const k = Math.min(1, r.dark / 2.5);
    c.fillStyle = `rgba(3,6,12,${0.35 + 0.5 * k})`;
    c.fillRect(0, 0, W, H);
    c.font = "800 22px system-ui, sans-serif";
    c.textAlign = "center";
    c.fillStyle = `rgba(255,77,94,${0.6 + 0.4 * Math.sin(r.t * 12)})`;
    c.fillText("The dark is closing in. Find a pearl!", W / 2, H * 0.55);
  }
  // Zone banner.
  if (r.banner) {
    const t = r.banner.t;
    const a = t < 0.5 ? t / 0.5 : t > 2.3 ? Math.max(0, 1 - (t - 2.3) / 0.7) : 1;
    c.globalAlpha = a;
    c.textAlign = "center";
    c.font = "700 40px ReefDisplay, Georgia, serif";
    c.fillStyle = "#e9e4d8";
    c.strokeStyle = "rgba(3,6,12,.7)";
    c.lineWidth = 6;
    c.strokeText(r.banner.text, W / 2, H * 0.2);
    c.fillText(r.banner.text, W / 2, H * 0.2);
    c.font = "600 16px system-ui, sans-serif";
    c.fillStyle = "#c9a45c";
    c.fillText(r.banner.sub, W / 2, H * 0.2 + 30);
    c.globalAlpha = 1;
  }

  // Lantern meter (screen-fixed, inside the play column).
  const mw = 220;
  const mx = (W - mw) / 2;
  const my = 70;
  c.fillStyle = "rgba(5,8,14,.65)";
  c.fillRect(mx - 3, my - 3, mw + 6, 14);
  const frac = r.light / r.lightMax;
  const mg = c.createLinearGradient(mx, 0, mx + mw, 0);
  mg.addColorStop(0, "#ff8a3d");
  mg.addColorStop(1, "#ffd27a");
  c.fillStyle = frac < 0.2 ? "#ff4d5e" : mg;
  c.fillRect(mx, my, mw * frac, 8);
  c.strokeStyle = "#c9a45c";
  c.lineWidth = 1.5;
  c.strokeRect(mx - 3, my - 3, mw + 6, 14);
}

function draw() {
  drawWorld();
  // Dim the area outside the play column on wide screens.
  const c = stage.ctx;
  const { w, h } = stage.screen();
  c.fillStyle = "rgba(3,6,12,.45)";
  if (stage.offX > 0) { c.fillRect(0, 0, stage.offX, h); c.fillRect(w - stage.offX, 0, stage.offX, h); }
}

// ---------- HUD & screens ----------
let lastDepth = -1;
let lastPearls = -1;
function updateHud(r: Run) {
  const d = Math.floor(r.y / 10);
  if (d !== lastDepth) { $("depth").textContent = `${d} m`; lastDepth = d; }
  if (r.pearls !== lastPearls) { $("pearls").textContent = `◉ ${r.pearls}`; lastPearls = r.pearls; }
}

let toastTimer = 0;
function toast(msg: string) {
  const el = $("toast");
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => { el.hidden = true; }, 1800);
}

const SCREENS = ["menu", "shop", "settings", "paused", "over"];
function show(id: string | null) {
  for (const s of SCREENS) $(s).hidden = s !== id;
  const playing = id === null;
  $("topbar").hidden = !playing;
  if (id === "menu") refreshMenu();
  if (id === "shop") renderShop();
  const first = id ? $(id).querySelector<HTMLButtonElement>(".btn.primary") : null;
  first?.focus({ preventScroll: true });
}

function refreshMenu() {
  const s = store.get();
  $("bestDepth").textContent = `${s.best} m`;
  $("bank").textContent = String(s.bank);
  const today = dailySeed();
  $("dailyNote").textContent = s.daily.date === today ? `Today's Daily Dive best: ${s.daily.best} m. Same trench for everyone, all day.` : "Daily Dive: the same trench for everyone today.";
}

function renderShop() {
  const s = store.get();
  $("shopBank").textContent = String(s.bank);
  const list = $("shopList");
  list.innerHTML = "";
  for (const u of UPGRADES) {
    const lv = s.upg[u.id];
    const cost = u.cost[lv];
    list.append(shopItem(`${u.name} <span class="pips">${"●".repeat(lv)}${"○".repeat(3 - lv)}</span>`, u.desc, cost === undefined ? "Maxed" : `${cost} ◉`, cost === undefined || s.bank < cost, () => {
      const cur = store.get();
      store.set({ ...cur, bank: cur.bank - cost, upg: { ...cur.upg, [u.id]: cur.upg[u.id] + 1 } });
      sound.tone(660, 0.12, "triangle", 0.3, 990);
      renderShop();
    }));
  }
  for (const it of SUPPLIES) {
    const have = s.supplies[it.id];
    list.append(shopItem(`${it.name}${have ? ` <span class="small">(have ${have})</span>` : ""}`, it.desc, `${it.cost} ◉`, s.bank < it.cost, () => {
      const cur = store.get();
      store.set({ ...cur, bank: cur.bank - it.cost, supplies: { ...cur.supplies, [it.id]: cur.supplies[it.id] + 1 } });
      sound.tone(660, 0.12, "triangle", 0.3, 990);
      renderShop();
    }));
  }
}

function shopItem(titleHtml: string, desc: string, label: string, disabled: boolean, buy: () => void) {
  const el = document.createElement("div");
  el.className = "item";
  const b = document.createElement("b");
  b.innerHTML = titleHtml; // fixed strings from this file only
  const p = document.createElement("p");
  p.textContent = desc;
  const btn = document.createElement("button");
  btn.className = "btn";
  btn.textContent = label;
  btn.disabled = disabled;
  btn.addEventListener("click", buy);
  el.append(b, btn, p);
  return el;
}

function start(daily: boolean) {
  sound.unlock();
  run = newRun(daily);
  lastDepth = lastPearls = -1;
  mode = "play";
  show(null);
  const hint = $("hint");
  hint.hidden = false;
  setTimeout(() => { hint.hidden = true; }, 3500);
  if (run.shield) toast("Bubble shield ready");
  else if (run.startY > 0) toast("Head start: 250 m");
}

function pause() {
  if (mode !== "play") return;
  mode = "paused";
  held = false;
  show("paused");
}
function resume() {
  if (mode !== "paused") return;
  mode = "play";
  show(null);
}

// ---------- input ----------
function turn(dir?: 1 | -1) {
  if (mode !== "play" || !run || run.stun > 0) return;
  const next = dir ?? (run.dir === 1 ? -1 : 1);
  if (next !== run.dir) {
    run.dir = next;
    sound.tone(520, 0.07, "triangle", 0.25, 720);
  }
}

host.addEventListener("pointerdown", (e) => {
  if ((e.target as HTMLElement).closest(".screen, .topbar")) return;
  sound.unlock();
  if (mode !== "play") return;
  e.preventDefault();
  held = true;
  turn();
  if (run) run.diving = true;
});
const release = () => { held = false; if (run) run.diving = false; };
window.addEventListener("pointerup", release);
window.addEventListener("pointercancel", release);

window.addEventListener("keydown", (e) => {
  if (e.repeat && (e.code === "Space" || e.code === "ArrowLeft" || e.code === "ArrowRight")) return;
  if (e.code === "Escape" || e.code === "KeyP") { if (mode === "play") pause(); else if (mode === "paused") resume(); return; }
  if (mode !== "play" || !run) return;
  if (e.code === "Space") { e.preventDefault(); turn(); }
  else if (e.code === "ArrowLeft" || e.code === "KeyA") turn(-1);
  else if (e.code === "ArrowRight" || e.code === "KeyD") turn(1);
  else if (e.code === "ArrowDown" || e.code === "KeyS" || e.code === "ShiftLeft") run.diving = true;
});
window.addEventListener("keyup", (e) => {
  if (!run) return;
  if (e.code === "ArrowDown" || e.code === "KeyS" || e.code === "ShiftLeft") run.diving = held;
});
window.addEventListener("blur", pause);
document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
reef.onPause(pause);

// ---------- buttons ----------
$("play").addEventListener("click", () => start(false));
$("daily").addEventListener("click", () => start(true));
$("again").addEventListener("click", () => start(run?.daily ?? false));
$("shopBtn").addEventListener("click", () => show("shop"));
$("overShop").addEventListener("click", () => show("shop"));
$("shopDone").addEventListener("click", () => show(mode === "over" ? "over" : "menu"));
$("overMenu").addEventListener("click", () => { mode = "menu"; run = null; show("menu"); });
$("settingsBtn").addEventListener("click", () => show("settings"));
$("settingsDone").addEventListener("click", () => show("menu"));
$("pauseBtn").addEventListener("click", pause);
$("resume").addEventListener("click", resume);
$("quit").addEventListener("click", () => { if (run) { mode = "play"; die(run); } });
$("feedback").addEventListener("click", () => {
  if (!run) return;
  reef.send({ type: "feedback", game: GAME, context: { depth: Math.floor(run.y / 10), zone: ZONES[run.zone].name, pearls: run.pearls, mode: run.daily ? "daily" : "dive", version: VERSION } });
  toast("Opening feedback on The Reef");
});

const optSound = $<HTMLInputElement>("optSound");
const optMotion = $<HTMLInputElement>("optMotion");
const optBright = $<HTMLInputElement>("optBright");
optSound.checked = store.get().sound;
optMotion.checked = store.get().reducedMotion;
optBright.checked = store.get().bright;
optSound.addEventListener("change", () => { store.set({ ...store.get(), sound: optSound.checked }); sound.setMuted(!optSound.checked); });
optMotion.addEventListener("change", () => store.set({ ...store.get(), reducedMotion: optMotion.checked }));
optBright.addEventListener("change", () => store.set({ ...store.get(), bright: optBright.checked }));

// Dev-only hook for automated play tests; stripped from production builds.
if (import.meta.env.DEV) (window as unknown as { __ld: unknown }).__ld = { get run() { return run; }, turn, get mode() { return mode; } };

// ---------- boot ----------
reef.captureErrors(GAME);
(async () => {
  art = await loadImages(SPR);
  const painted = await loadImages(PAINT);
  ZONES.forEach((z, i) => {
    const key = Object.keys(painted).find((k) => z.key.some((needle) => k.toLowerCase().includes(needle)));
    zoneArt[i] = key ? painted[key] : null;
  });
  titleArt = painted["title"] ?? null;
  show("menu");
  reef.send({ type: "ready", game: GAME, version: VERSION });
  runLoop(step, draw);
})();
