// Tidepool Merge — a Reef Original. Sliding merge puzzle with a tide.
import { Stage, runLoop, rng, dailySeed, save, Sound, loadImages, clamp, prefersReducedMotion } from "@shared/engine";
import { reef } from "@shared/reef";
import "@shared/ui.css";
import { N, MAX_TIER, newState, move, shoo, canMove, level, LEVELS, idx, rowOf, colOf, type State, type Dir, type MoveResult, type Level } from "./board";

const GAME = "tidepool-merge";
const VERSION = "1.1.1";
const W = 600;
const H = 960;
const BOARD = 540;
const BX = (W - BOARD) / 2;
const BY = 200;
const CELL = BOARD / N;
const SLIDE_MS = 120;

const TIER_NAMES = ["", "Sand", "Pebble", "Cockle shell", "Spiral shell", "Pearl", "Sea-glass", "Brass gear", "Compass", "Small lantern", "Great Lantern"];
const TIER_FILES = ["", "tier-01-sand", "tier-02-pebble", "tier-03-cockle-shell", "tier-04-spiral-shell", "tier-05-pearl", "tier-06-sea-glass", "tier-07-brass-gear", "tier-08-compass", "tier-09-small-lantern", "tier-10-great-lantern"];
// GPT's note: keep early pieces small so size is a cue too.
const TIER_SCALE = [0, 0.56, 0.64, 0.72, 0.76, 0.7, 0.78, 0.82, 0.86, 0.86, 0.96];

// ---------- art ----------
const spriteUrls = import.meta.glob("../art/sprites/*.svg", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const paintUrls = import.meta.glob("../art/web/*.webp", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const byName = (u: Record<string, string>) => Object.fromEntries(Object.entries(u).map(([p, v]) => [p.split("/").pop()!.replace(/\.\w+$/, ""), v]));
type Img = HTMLImageElement | null;
let art: Record<string, Img> = {};
let backdrop: Img = null;

// ---------- saves ----------
type Saved = { seed: number; state: State } | null;
const store = save("tidepool-merge", {
  bestScore: 0, bestTier: 1, endless: null as Saved, levelStars: [] as number[],
  daily: { date: 0, best: 0 }, sound: true, music: true, reducedMotion: prefersReducedMotion(), names: false,
});

// ---------- game ----------
type Mode = { kind: "endless" } | { kind: "daily" } | { kind: "level"; lv: Level };
let mode: Mode = { kind: "endless" };
let seed = 1;
let state: State | null = null;
let history: State[] = [];
let screen: "menu" | "play" | "over" | "other" = "menu";
let wonEndless = false;

// Animation of the last move.
let last: { res: MoveResult; prev: State; at: number } | null = null;
// Juice: bubbles, a short shake, callouts and a showcase for new big pieces.
let bubbles: { x: number; y: number; vx: number; vy: number; r: number; t: number; life: number; color: string }[] = [];
let shakeT = 0;
let callout: { text: string; t: number } | null = null;
let showcase: { tier: number; t: number } | null = null;
let lastFrame = performance.now();
function burst(x: number, y: number, n: number, color: string, spread = 70) {
  if (store.get().reducedMotion) return;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = spread * (0.3 + Math.random() * 0.7);
    bubbles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, r: 2 + Math.random() * 4, t: 0, life: 0.5 + Math.random() * 0.5, color });
  }
}

const host = document.getElementById("game")!;
const stage = new Stage(host, W, H);
const sound = new Sound();
const $m = (id: string) => document.getElementById(id) as HTMLInputElement;
sound.setMuted(!store.get().sound);
sound.musicOn = store.get().music;
sound.playMusic({ root: 196, scale: [0, 2, 4, 7, 9], chords: [[0, 2, 4], [3, 5, 7], [1, 3, 5], [2, 4, 6]], bpm: 74, rest: 0.45, brightness: 1600 });
$m("optMusic").checked = store.get().music;
$m("optMusic").addEventListener("change", () => { const on = $m("optMusic").checked; store.set({ ...store.get(), music: on }); sound.setMusic(on); });
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const randFor = (s: State) => rng(seed * 31 + s.moves * 7919 + 17);

function startGame(m: Mode, resume = false) {
  sound.unlock();
  mode = m;
  const saved = store.get().endless;
  if (m.kind === "endless" && resume && saved) {
    seed = saved.seed;
    state = { ...saved.state, pressure: true, baseTide: saved.state.baseTide ?? 8 };
  } else {
    seed = m.kind === "daily" ? dailySeed() : m.kind === "level" ? m.lv.seed : (Math.random() * 2 ** 31) | 0;
    state = newState(rng(seed), m.kind === "level" ? { tideEvery: m.lv.tideEvery, rocks: m.lv.rocks, start: m.lv.start } : { pressure: true });
  }
  history = [];
  last = null;
  wonEndless = state.best >= MAX_TIER;
  screen = "play";
  show(null);
  updateHud();
  persist();
}

function persist() {
  if (mode.kind === "endless" && state) store.set({ ...store.get(), endless: { seed, state } });
}

function doMove(dir: Dir) {
  if (screen !== "play" || !state || (last && performance.now() - last.at < SLIDE_MS)) return;
  const prev = state;
  const res = move(prev, dir, randFor(prev));
  if (!res.moved) { sound.tone(140, 0.06, "sine", 0.15); return; }
  commit(prev, res);
}

function doShoo() {
  if (screen !== "play" || !state?.crab) return;
  const prev = state;
  commit(prev, shoo(prev, randFor(prev)));
  toast("Shoo!");
}

function commit(prev: State, res: MoveResult) {
  history = [...history.slice(-1), prev];
  state = res.state;
  last = { res, prev, at: performance.now() };
  // Sound: whoosh, then a chime pitched by the best merge.
  sound.noise(0.08, 1800, 0.12);
  const top = res.merges.reduce((a, m) => Math.max(a, m.tier), 0);
  if (top) setTimeout(() => sound.tone(220 * 2 ** (top / 4), 0.18, "triangle", 0.35, 330 * 2 ** (top / 4)), SLIDE_MS);
  if (res.tideHit) setTimeout(() => sound.noise(0.5, 700, 0.35), SLIDE_MS);
  if (res.rocksBroken.length) setTimeout(() => sound.noise(0.2, 2400, 0.3), SLIDE_MS);
  if (res.stolen) { toast(`The crab took your ${TIER_NAMES[res.stolen.tier].toLowerCase()}!`); sound.tone(500, 0.1, "square", 0.12, 300); }
  else if (res.crabScared && res.merges.length) toast("The crab scuttles off");
  setTimeout(() => {
    for (const m of res.merges) { const p = cellXY(m.at); burst(p.x, p.y, 6 + m.tier, m.tier >= 7 ? "255,210,122" : "214,230,229", 50 + m.tier * 8); }
    if (res.tideHit) shakeT = 0.35;
    for (const r of res.rocksBroken) { const p = cellXY(r); burst(p.x, p.y, 14, "150,160,170", 90); }
  }, SLIDE_MS);
  if (res.merges.length >= 3) reef.achieve(GAME, "triple");
  for (const [tier, id] of [[5, "pearl"], [8, "compass"], [10, "great-lantern"]] as const) if (top >= tier) reef.achieve(GAME, id);
  if (res.merges.length >= 2) callout = { text: ["", "", "Double!", "Triple!", "Quadruple!"][res.merges.length] ?? `Cascade ×${res.merges.length}!`, t: 0 };
  if (top >= 7 && top > prev.best) { showcase = { tier: top, t: 0 }; setTimeout(() => [392, 523, 659, 784].forEach((f, i) => setTimeout(() => sound.tone(f, 0.3, "triangle", 0.3), i * 110)), SLIDE_MS); }
  else if (top >= 5 && top > prev.best) toast(`New piece: ${TIER_NAMES[top]}`);
  else if (res.rockGrown !== undefined) toast("A barnacle rock settles in the pool");
  if (res.state.tideEvery < prev.tideEvery) setTimeout(() => toast(`The tide quickens: every ${res.state.tideEvery} moves`), 900);
  persist();
  updateHud();
  checkEnd();
}

function undo() {
  if (screen !== "play" || !state || !history.length || state.undos <= 0) return;
  const restored = { ...history[history.length - 1], undos: state.undos - 1, undoEarnedAt: state.undoEarnedAt };
  history = history.slice(0, -1);
  state = restored;
  last = null;
  sound.tone(660, 0.1, "sine", 0.25, 440);
  persist();
  updateHud();
}

function checkEnd() {
  if (!state) return;
  const s = state;
  if (mode.kind === "level") {
    const lv = mode.lv;
    if (s.best >= lv.goal) return finish(true);
    if (s.moves >= lv.moves || !canMove(s)) return finish(false);
    return;
  }
  if (s.best >= MAX_TIER && !wonEndless) {
    wonEndless = true;
    toast("The Great Lantern is lit! Keep going for score.");
    sound.tone(392, 0.8, "sine", 0.4, 784);
  }
  if (!canMove(s)) finish(false);
}

function finish(won: boolean) {
  if (!state) return;
  const s = state;
  screen = "over";
  const saveNow = store.get();
  const next = { ...saveNow, bestScore: Math.max(saveNow.bestScore, s.score), bestTier: Math.max(saveNow.bestTier, s.best) };
  let title = "Pool's full";
  let sub = "No moves left.";
  $("nextLevel").hidden = true;
  if (mode.kind === "endless") next.endless = null;
  if (mode.kind === "daily") {
    const today = dailySeed();
    next.daily = { date: today, best: Math.max(saveNow.daily.date === today ? saveNow.daily.best : 0, s.score) };
    sub = `Daily Pool · today's best ${next.daily.best}`;
  }
  if (mode.kind === "level") {
    const lv = mode.lv;
    if (won) {
      const left = (lv.moves - s.moves) / lv.moves;
      const stars = left >= 0.4 ? 3 : left >= 0.15 ? 2 : 1;
      const arr = [...saveNow.levelStars];
      arr[lv.n - 1] = Math.max(arr[lv.n - 1] ?? 0, stars);
      if (stars === 3) reef.achieve(GAME, "three-stars");
      if (lv.n === 30) reef.achieve(GAME, "last-chart");
      next.levelStars = arr;
      title = `Chart ${lv.n} complete`;
      sub = `${"★".repeat(stars)}${"☆".repeat(3 - stars)} · ${lv.moves - s.moves} moves to spare`;
      $("nextLevel").hidden = lv.n >= LEVELS;
      sound.tone(523, 0.5, "triangle", 0.4, 1046);
    } else {
      title = "The tide turned";
      sub = `Chart ${lv.n}: build a ${TIER_NAMES[lv.goal].toLowerCase()} in ${lv.moves} moves.`;
    }
  }
  store.set(next);
  $("overTitle").textContent = title;
  $("overSub").textContent = sub;
  $("overScore").textContent = String(s.score);
  $("overPiece").textContent = TIER_NAMES[s.best];
  $("feedback").hidden = !reef.connected;
  // Chart scores aren't comparable across charts, so only endless and daily go to the leaderboards.
  // Each day's pool is a different course, so it gets its own board.
  if (mode.kind !== "level") reef.send({ type: "score", game: GAME, mode: mode.kind === "daily" ? `daily-${dailySeed()}` : mode.kind, value: s.score, label: `${s.score} pts · ${TIER_NAMES[s.best]}` });
  if (mode.kind === "daily") reef.achieve(GAME, "daily-pool");
  setTimeout(() => show("over"), 500);
}

// ---------- drawing ----------
const cellXY = (i: number) => ({ x: BX + colOf(i) * CELL + CELL / 2, y: BY + rowOf(i) * CELL + CELL / 2 });

function drawImg(img: Img, x: number, y: number, size: number, alpha = 1, angle = 0, flip = false) {
  if (!img) return;
  const c = stage.ctx;
  const ar = img.width / img.height || 1;
  const w = ar >= 1 ? size : size * ar;
  const h = ar >= 1 ? size / ar : size;
  c.save();
  c.globalAlpha = alpha;
  c.translate(x, y);
  if (angle) c.rotate(angle);
  if (flip) c.scale(-1, 1);
  c.drawImage(img, -w / 2, -h / 2, w, h);
  c.restore();
}

function drawPiece(tier: number, x: number, y: number, scale = 1, alpha = 1) {
  drawImg(art[TIER_FILES[tier]], x, y, CELL * TIER_SCALE[tier] * scale, alpha);
  if (store.get().names) {
    const c = stage.ctx;
    c.globalAlpha = alpha;
    c.font = "600 13px system-ui, sans-serif";
    c.textAlign = "center";
    c.fillStyle = "#e9e4d8";
    c.strokeStyle = "rgba(5,8,14,.85)";
    c.lineWidth = 4;
    c.strokeText(TIER_NAMES[tier], x, y + CELL * 0.42);
    c.fillText(TIER_NAMES[tier], x, y + CELL * 0.42);
    c.globalAlpha = 1;
  }
}

function drawBoardFrame() {
  const c = stage.ctx;
  c.fillStyle = "rgba(5,10,18,.55)";
  c.strokeStyle = "#c9a45c";
  c.lineWidth = 3;
  roundRect(BX - 14, BY - 14, BOARD + 28, BOARD + 28, 22);
  c.fill();
  c.stroke();
  for (let i = 0; i < N * N; i++) {
    const { x, y } = cellXY(i);
    if (art["tile-slot"]) { c.globalAlpha = 0.42; c.drawImage(art["tile-slot"]!, x - CELL / 2 + 3, y - CELL / 2 + 3, CELL - 6, CELL - 6); c.globalAlpha = 1; }
    else { c.fillStyle = "rgba(95,140,150,.25)"; c.fillRect(x - CELL / 2 + 4, y - CELL / 2 + 4, CELL - 8, CELL - 8); }
  }
}

function roundRect(x: number, y: number, w: number, h: number, r: number) {
  const c = stage.ctx;
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function drawTide(s: State, now: number) {
  // Wave marker outside the board on the side the tide comes from, at its line.
  const { side, line } = s.tide;
  const horiz = side === "L" || side === "R";
  const along = (horiz ? BY : BX) + line * CELL + CELL / 2;
  const cx = side === "L" ? BX - 4 - 30 : side === "R" ? BX + BOARD + 34 : along;
  const cy = side === "U" ? BY - 34 : side === "D" ? BY + BOARD + 34 : along;
  const urgent = s.tideIn <= 2;
  const pulse = urgent && !store.get().reducedMotion ? 1 + Math.sin(now / 120) * 0.08 : 1;
  const angle = { L: 0, R: Math.PI, U: Math.PI / 2, D: -Math.PI / 2 }[side];
  // Highlight the line that will shift.
  const c = stage.ctx;
  c.fillStyle = urgent ? "rgba(95,211,198,.22)" : "rgba(95,211,198,.1)";
  if (horiz) c.fillRect(BX, BY + line * CELL, BOARD, CELL);
  else c.fillRect(BX + line * CELL, BY, CELL, BOARD);
  drawImg(art["tide-wave"], cx, cy, 72 * pulse, 1, angle);
  c.font = "800 22px system-ui, sans-serif";
  c.textAlign = "center";
  c.fillStyle = urgent ? "#5fd3c6" : "#e9e4d8";
  const tx = side === "L" || side === "R" ? cx : cx + 40;
  const ty = side === "U" || side === "D" ? cy + 5 : cy + 40;
  c.fillText(String(s.tideIn), tx, ty);
}

function drawCrab(s: State, prev: State | null, t: number, now: number) {
  if (!s.crab) return;
  const to = cellXY(idx(s.crab.row, s.crab.col));
  let x = to.x, y = to.y;
  if (prev?.crab && t < 1) {
    const from = cellXY(idx(prev.crab.row, prev.crab.col));
    x = from.x + (to.x - from.x) * t;
    y = from.y + (to.y - from.y) * t;
  }
  const frame = 1 + (Math.floor(now / 140) % 4);
  drawImg(art[`crab-walk-${frame}`], x, y + 10, CELL * 0.62, 1, 0, s.crab.step < 0);
}

function draw() {
  const c = stage.ctx;
  const { w, h } = stage.screen();
  c.fillStyle = "#05080e";
  c.fillRect(0, 0, w, h);
  if (backdrop) {
    const sc = Math.max(w / backdrop.width, h / backdrop.height);
    c.drawImage(backdrop, (w - backdrop.width * sc) / 2, (h - backdrop.height * sc) / 2, backdrop.width * sc, backdrop.height * sc);
    c.fillStyle = "rgba(4,8,14,.35)";
    c.fillRect(0, 0, w, h);
  }
  stage.begin();
  if (shakeT > 0 && !store.get().reducedMotion) { shakeT = Math.max(0, shakeT - 1 / 60); c.translate((Math.random() - 0.5) * 10 * shakeT, (Math.random() - 0.5) * 10 * shakeT); }
  drawBoardFrame();
  const now = performance.now();
  const s = state;
  if (!s) {
    // Menu: a still life of a few pieces.
    [[6, 1], [7, 3], [11, 5], [12, 7], [13, 9], [17, 8], [18, 10]].forEach(([i, t]) => { const p = cellXY(i); drawPiece(t, p.x, p.y); });
    return;
  }
  const motion = !store.get().reducedMotion;
  const elapsed = last ? now - last.at : Infinity;
  const t = motion ? clamp(elapsed / SLIDE_MS, 0, 1) : 1;
  const ease = 1 - (1 - t) ** 3;
  drawTide(s, now);

  if (last && t < 1) {
    // Mid-slide: draw the previous board's rocks and the moving pieces.
    const prevTier = new Map(last.prev.grid.flatMap((cl) => (cl?.kind === "tile" ? [[cl.id, cl.tier] as const] : [])));
    last.prev.grid.forEach((cl, i) => { if (cl?.kind === "rock") { const p = cellXY(i); drawImg(art[cl.hp < 2 ? "barnacle-rock-cracked" : "barnacle-rock-intact"], p.x, p.y, CELL * 0.86); } });
    for (const a of last.res.anims) {
      const tier = prevTier.get(a.id);
      if (!tier) continue;
      const f = cellXY(a.from), to = cellXY(a.to);
      drawPiece(tier, f.x + (to.x - f.x) * ease, f.y + (to.y - f.y) * ease);
    }
  } else {
    const after = elapsed - SLIDE_MS;
    s.grid.forEach((cl, i) => {
      if (!cl) return;
      const p = cellXY(i);
      if (cl.kind === "rock") { drawImg(art[cl.hp < 2 ? "barnacle-rock-cracked" : "barnacle-rock-intact"], p.x, p.y, CELL * 0.86); return; }
      let scale = 1;
      if (motion && last && after < 160) {
        if (last.res.merges.some((m) => m.at === i)) scale = 1 + 0.18 * Math.sin((after / 160) * Math.PI);
        if (last.res.spawned === i || last.res.deposited.includes(i)) scale = clamp(after / 140, 0, 1);
      }
      drawPiece(cl.tier, p.x, p.y, scale);
    });
    if (last && motion && after < 400) {
      // Merge splashes, washed-away pieces and the tide sweep.
      for (const m of last.res.merges) { const p = cellXY(m.at); drawImg(art["merge-splash"], p.x, p.y - 10, CELL * (0.6 + after / 500), 1 - after / 400); }
      for (const wsh of last.res.washed) { const p = cellXY(wsh.at); drawPiece(wsh.tier, p.x, p.y, 1, 1 - after / 400); }
      if (last.res.tideHit) {
        const k = after / 400;
        const side = last.prev.tide.side;
        const ln = last.prev.tide.line;
        const horiz = side === "L" || side === "R";
        const pos = (horiz ? BX : BY) + (side === "L" || side === "U" ? k : 1 - k) * BOARD;
        const along = (horiz ? BY : BX) + ln * CELL + CELL / 2;
        drawImg(art["tide-wave"], horiz ? pos : along, horiz ? along : pos, CELL * 0.9, 1 - k, { L: 0, R: Math.PI, U: Math.PI / 2, D: -Math.PI / 2 }[side]);
      }
    }
  }
  drawCrab(s, last?.prev ?? null, ease, now);

  // Bubbles, callouts and the big-piece showcase.
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  for (const b of bubbles) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 0.95; b.vy = b.vy * 0.95 - 50 * dt; }
  bubbles = bubbles.filter((b) => b.t < b.life);
  for (const b of bubbles) {
    c.globalAlpha = Math.max(0, 1 - b.t / b.life);
    c.strokeStyle = `rgba(${b.color},1)`;
    c.lineWidth = 1.5;
    c.beginPath(); c.arc(b.x, b.y, b.r, 0, Math.PI * 2); c.stroke();
  }
  c.globalAlpha = 1;
  if (callout) {
    callout.t += dt;
    const k = callout.t / 0.9;
    if (k >= 1) callout = null;
    else {
      c.globalAlpha = 1 - k * k;
      c.font = `800 ${34 + 10 * Math.sin(Math.min(1, k * 4) * Math.PI / 2)}px system-ui, sans-serif`;
      c.textAlign = "center";
      c.strokeStyle = "rgba(5,8,14,.8)"; c.lineWidth = 6;
      c.fillStyle = "#ffd27a";
      c.strokeText(callout.text, W / 2, BY - 40 - k * 20);
      c.fillText(callout.text, W / 2, BY - 40 - k * 20);
      c.globalAlpha = 1;
    }
  }
  if (showcase) {
    showcase.t += dt;
    const t = showcase.t;
    if (t > 2.4) showcase = null;
    else {
      const a = t < 0.3 ? t / 0.3 : t > 1.8 ? 1 - (t - 1.8) / 0.6 : 1;
      c.globalAlpha = a * 0.75;
      c.fillStyle = "#05080e";
      c.fillRect(0, 0, W, H);
      c.globalAlpha = a;
      const glow = c.createRadialGradient(W / 2, H / 2 - 30, 10, W / 2, H / 2 - 30, 220);
      glow.addColorStop(0, "rgba(255,210,122,.45)"); glow.addColorStop(1, "rgba(255,210,122,0)");
      c.fillStyle = glow; c.fillRect(0, 0, W, H);
      const pop = 1 + 0.15 * Math.sin(Math.min(1, t / 0.5) * Math.PI);
      drawImg(art[TIER_FILES[showcase.tier]], W / 2, H / 2 - 30, 220 * pop, a, store.get().reducedMotion ? 0 : Math.sin(t * 2) * 0.05);
      c.font = "700 38px ReefDisplay, Georgia, serif";
      c.textAlign = "center";
      c.fillStyle = "#e9e4d8";
      c.fillText(TIER_NAMES[showcase.tier], W / 2, H / 2 + 130);
      c.font = "600 16px system-ui, sans-serif";
      c.fillStyle = "#c9a45c";
      c.fillText(showcase.tier === MAX_TIER ? "The Great Lantern is lit!" : "New piece discovered", W / 2, H / 2 + 160);
      c.globalAlpha = 1;
    }
  }

  // Level goal panel under the board.
  if (mode.kind === "level") {
    const lv = mode.lv;
    c.font = "600 16px system-ui, sans-serif";
    c.textAlign = "center";
    c.fillStyle = "#e9e4d8";
    c.fillText(`Goal: ${TIER_NAMES[lv.goal]}`, W / 2, BY + BOARD + 70);
    drawPiece(lv.goal, W / 2, BY + BOARD + 120, 0.7);
  }
}

// ---------- HUD & screens ----------
function updateHud() {
  if (!state) return;
  $("score").textContent = `${state.score}`;
  $("undoCount").textContent = String(state.undos);
  $<HTMLButtonElement>("undo").disabled = state.undos <= 0 || !history.length;
  $("tideChip").textContent = state.tideIn === 1 ? "Tide next move!" : `Tide in ${state.tideIn}`;
  const goal = $("goal");
  if (mode.kind === "level") {
    goal.hidden = false;
    goal.textContent = `Chart ${mode.lv.n} · ${Math.max(0, mode.lv.moves - state.moves)} moves`;
  } else if (mode.kind === "daily") {
    goal.hidden = false;
    goal.textContent = "Daily Pool";
  } else goal.hidden = true;
}

let toastTimer = 0;
function toast(msg: string) {
  const el = $("toast");
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => { el.hidden = true; }, 1800);
}

const SCREENS = ["menu", "how", "levels", "settings", "paused", "over"];
function show(id: string | null) {
  for (const s of SCREENS) $(s).hidden = s !== id;
  $("topbar").hidden = id !== null;
  $("bottombar").hidden = id !== null;
  if (id === "menu") {
    const s = store.get();
    $("bestScore").textContent = String(s.bestScore);
    $("bestPiece").textContent = TIER_NAMES[s.bestTier];
    $("endless").textContent = s.endless ? "Continue" : "Play";
  }
  if (id === "levels") renderLevels();
  (id ? $(id).querySelector<HTMLButtonElement>(".btn.primary, .btn") : null)?.focus({ preventScroll: true });
}

function renderLevels() {
  const stars = store.get().levelStars;
  const grid = $("levelGrid");
  grid.innerHTML = "";
  for (let n = 1; n <= LEVELS; n++) {
    const b = document.createElement("button");
    b.className = "btn";
    const got = stars[n - 1] ?? 0;
    const unlocked = n === 1 || (stars[n - 2] ?? 0) > 0;
    b.disabled = !unlocked;
    b.setAttribute("aria-label", `Chart ${n}${got ? `, ${got} stars` : ""}${unlocked ? "" : ", locked"}`);
    const num = document.createElement("span");
    num.textContent = String(n);
    const st = document.createElement("small");
    st.textContent = unlocked ? "★".repeat(got) + "☆".repeat(3 - got) : "🔒";
    b.append(num, st);
    b.addEventListener("click", () => startGame({ kind: "level", lv: level(n) }));
    grid.append(b);
  }
}

// ---------- input ----------
let down: { x: number; y: number } | null = null;
host.addEventListener("pointerdown", (e) => {
  if ((e.target as HTMLElement).closest(".screen, .topbar, .bottombar")) return;
  sound.unlock();
  down = { x: e.clientX, y: e.clientY };
});
host.addEventListener("pointerup", (e) => {
  if (!down) return;
  const dx = e.clientX - down.x, dy = e.clientY - down.y;
  down = null;
  if (Math.hypot(dx, dy) < 24) {
    // A tap: shoo the crab if it was tapped.
    if (state?.crab) {
      const p = stage.toWorld(e.clientX, e.clientY);
      const cpos = cellXY(idx(state.crab.row, state.crab.col));
      if (Math.abs(p.x - cpos.x) < CELL / 2 && Math.abs(p.y - cpos.y) < CELL / 2) doShoo();
    }
    return;
  }
  doMove(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "R" : "L") : dy > 0 ? "D" : "U");
});
window.addEventListener("keydown", (e) => {
  const map: Record<string, Dir> = { ArrowLeft: "L", ArrowRight: "R", ArrowUp: "U", ArrowDown: "D", KeyA: "L", KeyD: "R", KeyW: "U", KeyS: "D" };
  if (map[e.code] && screen === "play") { e.preventDefault(); doMove(map[e.code]); }
  else if (e.code === "KeyZ" && (e.ctrlKey || e.metaKey)) undo();
  else if (e.code === "Escape" && screen === "play") { screen = "other"; show("paused"); }
});
reef.onPause(() => { if (screen === "play") { screen = "other"; show("paused"); } });

// ---------- buttons ----------
$("endless").addEventListener("click", () => startGame({ kind: "endless" }, true));
$("daily").addEventListener("click", () => startGame({ kind: "daily" }));
$("charts").addEventListener("click", () => show("levels"));
$("levelsBack").addEventListener("click", () => show("menu"));
$("howBtn").addEventListener("click", () => show("how"));
$("howDone").addEventListener("click", () => show("menu"));
$("settingsBtn").addEventListener("click", () => show("settings"));
$("settingsDone").addEventListener("click", () => show("menu"));
$("pauseBtn").addEventListener("click", () => { screen = "other"; show("paused"); });
$("resume").addEventListener("click", () => { screen = "play"; show(null); });
$("restart").addEventListener("click", () => startGame(mode, false));
$("toMenu").addEventListener("click", () => { screen = "menu"; state = null; show("menu"); });
$("again").addEventListener("click", () => startGame(mode, false));
$("nextLevel").addEventListener("click", () => { if (mode.kind === "level") startGame({ kind: "level", lv: level(mode.lv.n + 1) }); });
$("overMenu").addEventListener("click", () => { screen = "menu"; state = null; show("menu"); });
$("undo").addEventListener("click", undo);
$("feedback").addEventListener("click", () => {
  if (!state) return;
  reef.send({ type: "feedback", game: GAME, context: { mode: mode.kind, score: state.score, moves: state.moves, bestPiece: TIER_NAMES[state.best], version: VERSION } });
  toast("Opening feedback on The Reef");
});
const opts = [["optSound", "sound"], ["optMotion", "reducedMotion"], ["optNames", "names"]] as const;
for (const [id, key] of opts) {
  const el = $<HTMLInputElement>(id);
  el.checked = store.get()[key];
  el.addEventListener("change", () => {
    store.set({ ...store.get(), [key]: el.checked });
    if (key === "sound") sound.setMuted(!el.checked);
  });
}

if (import.meta.env.DEV) (window as unknown as { __tm: unknown }).__tm = { get state() { return state; }, doMove, get screen() { return screen; } };

// ---------- boot ----------
reef.captureErrors(GAME);
(async () => {
  art = await loadImages(byName(spriteUrls));
  const painted = await loadImages(byName(paintUrls));
  backdrop = painted["board-backdrop"] ?? null;
  show("menu");
  reef.send({ type: "ready", game: GAME, version: VERSION });
  runLoop(() => {}, draw);
})();
