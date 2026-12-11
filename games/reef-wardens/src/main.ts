// Reef Wardens — a Reef Original. Tower defense with living coral and a tide that rewrites the routes.
import { Stage, runLoop, rng, save, Sound, loadImages, prefersReducedMotion, type Rng } from "@shared/engine";
import { reef } from "@shared/reef";
import "@shared/ui.css";
import {
  MAPS, CORALS, FUSED, RELICS, ENEMIES, WAVES, TILE, OY, COLS, ROWS, newGame, callWave, canCallWave, step, plant, feed, feedCost, fuse, fusePartner,
  uproot, refund, takeRelic, stats, coralAt, isSocket, cellCenter, tideFor, pointAt, STAGE_XP, type Game, type Kind, type Pt, type MapDef, type Coral,
} from "./game";

const GAME = "reef-wardens";
const VERSION = "1.1.1";
const W = 1280;
const H = 720;

// ---------- art ----------
const spriteUrls = import.meta.glob("../art/sprites/*.svg", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const paintUrls = import.meta.glob("../art/web/*.webp", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const byName = (u: Record<string, string>) => Object.fromEntries(Object.entries(u).map(([p, v]) => [p.split("/").pop()!.replace(/\.\w+$/, ""), v]));
const SPRITE_URL = byName(spriteUrls);
const PAINT_URL = byName(paintUrls);
type Img = HTMLImageElement | null;
let art: Record<string, Img> = {};
let paint: Record<string, Img> = {};
const KIND_FILE: Record<Kind, string> = { needle: "needle-coral", brain: "brain-coral", fan: "fan-coral", lantern: "lantern-polyp" };
const STAGE_SIZE = [0, 60, 72, 86];
const KINDS: Kind[] = ["needle", "brain", "fan", "lantern"];

// ---------- saves ----------
const store = save("reef-wardens", {
  stars: {} as Record<string, number>, endlessBest: {} as Record<string, number>,
  sound: true, music: true, reducedMotion: prefersReducedMotion(), ranges: false, seenHow: false,
});

// ---------- state ----------
let g: Game | null = null;
let map: MapDef = MAPS[0];
let rand: Rng = rng(1);
let playing = false;
let speed = 1;
let selected: Pt | null = null;
let previewKind: Kind | null = null;
let hover: Pt | null = null;
let heartHitT = 0;
let floaters: { x: number; y: number; text: string; t: number }[] = [];
let bubbles: { x: number; y: number; vx: number; vy: number; r: number; t: number; life: number; color: string }[] = [];
const fired = new Map<number, number>();

function burst(x: number, y: number, n: number, color = "214,230,229", spread = 60) {
  if (!motion()) return;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = spread * (0.3 + Math.random() * 0.7);
    bubbles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, r: 2 + Math.random() * 4, t: 0, life: 0.6 + Math.random() * 0.5, color });
  }
}
const lastSound: Record<string, number> = {};
const seenTypes = new Set<string>();
const INTRO: Record<string, string> = {
  crab: "Rust Crabs are armoured: small hits barely scratch them. Brain pulses and grown corals cut through.",
  ray: "Oil Rays glide unseen. Only Lantern light (or a Prism Crown) lets your corals target them.",
  maw: "The Dredge Maw: slow, huge, armoured. Slow it with Fan Coral and hit it with everything.",
};

const host = document.getElementById("game")!;
const stage = new Stage(host, W, H);
const sound = new Sound();
const $m = (id: string) => document.getElementById(id) as HTMLInputElement;
sound.setMuted(!store.get().sound);
sound.musicOn = store.get().music;
sound.playMusic({ root: 146.83, scale: [0, 2, 3, 5, 7, 9, 10], chords: [[0, 2, 4], [3, 5, 7], [6, 8, 10], [4, 6, 8]], bpm: 88, rest: 0.4, brightness: 1500 });
$m("optMusic").checked = store.get().music;
$m("optMusic").addEventListener("change", () => { const on = $m("optMusic").checked; store.set({ ...store.get(), music: on }); sound.setMusic(on); });
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const motion = () => !store.get().reducedMotion;

function start(m: MapDef) {
  sound.unlock();
  map = m;
  g = newGame(m);
  rand = rng((Math.random() * 2 ** 31) | 0);
  selected = null;
  floaters = [];
  seenTypes.clear();
  seenTypes.add("eel");
  speed = 1;
  $("speedBtn").textContent = "1×";
  playing = true;
  show(null);
  updateHud();
  renderPanel();
  if (innerHeight > innerWidth) toast("Turn your device sideways for a bigger reef");
  else toast(`${m.name}: plant coral beside the current, then call the wave`);
}

// ---------- drawing helpers ----------
function drawImg(img: Img, x: number, y: number, w: number, h = w, angle = 0, alpha = 1) {
  if (!img) return;
  const c = stage.ctx;
  c.save();
  c.globalAlpha = alpha;
  c.translate(x, y);
  if (angle) c.rotate(angle);
  c.drawImage(img, -w / 2, -h / 2, w, h);
  c.restore();
}
/** Fit an image's own aspect inside a box of the given width. */
function drawFit(img: Img, x: number, y: number, w: number, angle = 0, alpha = 1) {
  if (!img) return;
  drawImg(img, x, y, w, (w * img.height) / (img.width || 1), angle, alpha);
}

const coralSprite = (c: Coral) => (c.fused === "crown" ? "fused-prism-crown" : c.fused === "rosette" ? "fused-tide-rosette" : `${KIND_FILE[c.kind]}-${c.stage}`);
const shownTide = () => (g ? (g.inWave ? tideFor(g.wave) : tideFor(g.wave + 1)) : "low");

// The water channels are painted once per map and tide, then animated with drifting chevrons.
let laneCache: { key: string; canvas: HTMLCanvasElement } | null = null;
function laneLayer(high: boolean) {
  const key = `${map.id}|${high}`;
  if (laneCache?.key === key || !g) return laneCache?.canvas ?? null;
  const cv = document.createElement("canvas");
  cv.width = W * 2; cv.height = H * 2;
  const c = cv.getContext("2d")!;
  c.scale(2, 2);
  c.lineJoin = "round";
  c.lineCap = "round";
  g.prep.lanes.forEach((l, li) => {
    const open = li === 0 || high;
    const path = () => { c.beginPath(); l.pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); };
    c.save();
    c.globalAlpha = open ? 1 : 0.35;
    // Soft shadowed bed, a cool channel, and a bright core where the current runs fastest.
    c.shadowColor = "rgba(2,12,20,.6)"; c.shadowBlur = 18;
    path(); c.strokeStyle = "rgba(6,28,40,.5)"; c.lineWidth = 54; c.stroke();
    c.shadowBlur = 0;
    path(); c.strokeStyle = "rgba(40,105,122,.55)"; c.lineWidth = 44; c.stroke();
    path(); c.strokeStyle = "rgba(95,211,198,.16)"; c.lineWidth = 22; c.stroke();
    path(); c.strokeStyle = "rgba(214,230,229,.18)"; c.lineWidth = 2; c.setLineDash([2, 10]); c.stroke();
    c.restore();
  });
  laneCache = { key, canvas: cv };
  return cv;
}

function chevron(x: number, y: number, angle: number, size: number, alpha: number, color = "214,230,229") {
  const c = stage.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.globalAlpha = alpha;
  c.strokeStyle = `rgba(${color},1)`;
  c.lineWidth = 3;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(-size * 0.6, -size);
  c.lineTo(size * 0.4, 0);
  c.lineTo(-size * 0.6, size);
  c.stroke();
  c.restore();
}

function drawLanes(now: number) {
  if (!g) return;
  const c = stage.ctx;
  const high = shownTide() === "high";
  const layer = laneLayer(high);
  if (layer) c.drawImage(layer, 0, 0, W, H);
  const flow = motion() ? (now / 1000) * 46 : 0;
  g.prep.lanes.forEach((l, li) => {
    if (li === 1 && !high) return;
    for (let d = (flow % 72) - 72; d < l.len; d += 72) {
      if (d < 0) continue;
      const at = pointAt(l, d);
      const edge = Math.min(1, d / 60, (l.len - d) / 60);
      chevron(at.p.x, at.p.y, at.angle, 6, 0.4 * edge);
    }
    // Between waves, show where the next wave will come from.
    if (!g!.inWave) {
      const pulse = motion() ? 0.5 + 0.5 * Math.sin(now / 220) : 1;
      for (let k = 0; k < 3; k++) {
        const at = pointAt(l, 40 + k * 18);
        chevron(at.p.x, at.p.y, at.angle, 10, 0.35 + 0.55 * pulse * (k / 2), "255,138,61");
      }
    }
  });
  if (!high) {
    const sb = g.prep.sandbar;
    const p = cellCenter(sb.at);
    drawFit(art["sandbar"], p.x, p.y, 92, sb.angle + Math.PI / 2);
  }
}

function drawRange(cell: Pt, r: number, strong: boolean) {
  const c = stage.ctx;
  const p = cellCenter(cell);
  c.beginPath();
  c.arc(p.x, p.y, r, 0, Math.PI * 2);
  c.fillStyle = strong ? "rgba(95,211,198,.10)" : "rgba(95,211,198,.05)";
  c.fill();
  c.setLineDash([6, 8]);
  c.strokeStyle = strong ? "rgba(214,230,229,.7)" : "rgba(214,230,229,.25)";
  c.lineWidth = 2;
  c.stroke();
  c.setLineDash([]);
}

function draw() {
  const c = stage.ctx;
  const { w, h } = stage.screen();
  c.fillStyle = "#05080e";
  c.fillRect(0, 0, w, h);
  stage.begin();
  const now = performance.now();
  const bg = paint[(g ? map : MAPS[0]).bg];
  if (bg) c.drawImage(bg, 0, 0, W, H);
  c.fillStyle = "rgba(4,10,18,.18)";
  c.fillRect(0, 0, W, H);
  if (!g) return;
  drawLanes(now);

  // Sockets.
  for (const s of g.prep.sockets) {
    if (coralAt(g, s)) continue;
    const p = cellCenter(s);
    const sel = selected && selected.x === s.x && selected.y === s.y;
    const hov = hover && hover.x === s.x && hover.y === s.y;
    drawImg(art["socket-tile"], p.x, p.y, sel ? 58 : 50, sel ? 58 : 50, 0, sel || hov ? 1 : 0.75);
    if (sel) { c.strokeStyle = "#5fd3c6"; c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y, 30, 0, Math.PI * 2); c.stroke(); }
  }
  // Ranges.
  if (store.get().ranges) for (const k of g.corals) drawRange(k.cell, stats(g, k).range, false);
  if (selected) {
    const k = coralAt(g, selected);
    if (k) drawRange(k.cell, stats(g, k).range, true);
    else if (previewKind) drawRange(selected, CORALS[previewKind].range * TILE * (g.relics.includes("watch") ? 1.15 : 1), true);
  }

  // Heart Coral.
  const hp = cellCenter(map.heart);
  const beat = motion() ? 1 + Math.sin(now / 380) * 0.03 : 1;
  const shake = heartHitT > 0 && motion() ? Math.sin(now / 20) * 4 * heartHitT : 0;
  const glow = c.createRadialGradient(hp.x, hp.y, 4, hp.x, hp.y, 70);
  glow.addColorStop(0, heartHitT > 0 ? "rgba(255,77,94,.55)" : "rgba(255,138,61,.4)");
  glow.addColorStop(1, "rgba(255,138,61,0)");
  c.fillStyle = glow;
  c.fillRect(hp.x - 70, hp.y - 70, 140, 140);
  drawFit(art["heart-coral"], hp.x + shake, hp.y, 92 * beat);

  // Corals.
  for (const k of g.corals) {
    const p = cellCenter(k.cell);
    const size = k.fused ? 92 : STAGE_SIZE[k.stage];
    const sway = motion() ? Math.sin(now / 900 + k.id * 1.7) * 0.05 : 0;
    const recoil = motion() ? Math.max(0, 1 - (now - (fired.get(k.id) ?? 0)) / 160) * 0.1 : 0;
    drawFit(art[coralSprite(k)], p.x, p.y, size * (1 + recoil), sway);
    if (selected && selected.x === k.cell.x && selected.y === k.cell.y) {
      c.strokeStyle = "#c9a45c"; c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y, size / 2 + 4, 0, Math.PI * 2); c.stroke();
    }
    if (fusePartner(g, k)) { // a quiet shimmer says "these two can fuse"
      c.strokeStyle = `rgba(233,228,216,${0.35 + 0.25 * Math.sin(now / 200)})`; c.lineWidth = 2; c.beginPath(); c.arc(p.x, p.y, size / 2 + 8, 0, Math.PI * 2); c.stroke();
    }
  }

  // Enemies.
  for (const e of g.enemies) {
    const def = { eel: ["smog-eel-swim", 125, 80], crab: ["rust-crab-walk", 115, 60], ray: ["oil-ray-glide", 150, 70], maw: ["dredge-maw", 150, 132] } as const;
    const [file, ms, size] = def[e.type];
    const f = 1 + (Math.floor((now + e.id * 37) / ms) % 4);
    if (e.slowT > 0) { c.strokeStyle = "rgba(95,211,198,.6)"; c.lineWidth = 2; c.beginPath(); c.ellipse(e.x, e.y, size * 0.42, size * 0.3, e.angle, 0, Math.PI * 2); c.stroke(); }
    if (e.burnT > 0) { c.fillStyle = "rgba(255,138,61,.25)"; c.beginPath(); c.arc(e.x, e.y, size * 0.36, 0, Math.PI * 2); c.fill(); }
    drawFit(art[`${file}-${f}`], e.x, e.y, size, e.angle, e.type === "ray" && !e.revealed ? 0.38 : e.hitT > 0 ? 0.75 : 1);
    if (e.hp < e.maxHp && (e.type !== "ray" || e.revealed)) {
      const bw = e.type === "maw" ? 80 : 36;
      c.fillStyle = "rgba(5,8,14,.8)"; c.fillRect(e.x - bw / 2, e.y - size * 0.42 - 8, bw, 5);
      c.fillStyle = e.type === "maw" ? "#ff8a3d" : "#ff4d5e"; c.fillRect(e.x - bw / 2, e.y - size * 0.42 - 8, (bw * Math.max(0, e.hp)) / e.maxHp, 5);
    }
  }
  // Needles.
  for (const s of g.shots) drawFit(art["needle"], s.x, s.y, 30, s.angle);
  // Effects.
  for (const f of g.fx) {
    const k = f.t / f.life;
    if (f.kind === "ring" || f.kind === "rosette") drawImg(art["pulse-ring"], f.x, f.y, (f.r ?? 64) * 2 * (0.55 + 0.45 * k), undefined, 0, 1 - k);
    if (f.kind === "ripple" || f.kind === "rosette") drawImg(art["slow-ripple"], f.x, f.y, (f.r ?? 64) * 2 * (0.5 + 0.5 * k), undefined, k * 0.6, 0.9 - k);
    if (f.kind === "spark") drawImg(art["hit-sparks"], f.x, f.y, 26, 26, 0, 1 - k);
    if (f.kind === "beam" && art["reveal-beam"]) {
      const len = Math.hypot(f.x2! - f.x, f.y2! - f.y);
      c.save(); c.globalAlpha = 1 - k; c.translate(f.x, f.y); c.rotate(Math.atan2(f.y2! - f.y, f.x2! - f.x));
      c.drawImage(art["reveal-beam"]!, 0, -11, len, 22); c.restore();
    }
  }
  // Bubbles.
  for (const b of bubbles) {
    c.globalAlpha = Math.max(0, 1 - b.t / b.life);
    c.strokeStyle = `rgba(${b.color},1)`;
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    c.stroke();
  }
  c.globalAlpha = 1;
  // Pearl floaters.
  c.font = "700 16px system-ui, sans-serif";
  c.textAlign = "center";
  for (const fl of floaters) {
    c.globalAlpha = 1 - fl.t;
    c.fillStyle = "#c9a45c";
    c.fillText(fl.text, fl.x, fl.y - fl.t * 26);
  }
  c.globalAlpha = 1;
}

// ---------- simulation tick ----------
function tick(dt: number) {
  heartHitT = Math.max(0, heartHitT - dt * 2);
  for (const f of floaters) f.t += dt * 1.2;
  floaters = floaters.filter((f) => f.t < 1);
  for (const b of bubbles) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 0.96; b.vy = b.vy * 0.96 - 40 * dt; }
  bubbles = bubbles.filter((b) => b.t < b.life);
  if (!g || !playing) return;
  step(g, dt * speed, rand);
  for (const e of g.enemies) if (!seenTypes.has(e.type)) { seenTypes.add(e.type); if (INTRO[e.type]) toast(INTRO[e.type], 5200); }
  if (g.events.length) handleEvents();
}

function playSound(kind: string, gap: number, fn: () => void) {
  const t = performance.now();
  if (t - (lastSound[kind] ?? 0) < gap) return;
  lastSound[kind] = t;
  fn();
}

function handleEvents() {
  if (!g) return;
  for (const e of g.events) {
    switch (e.type) {
      case "fire":
        fired.set(e.coral, performance.now());
        if (e.kind === "needle" || e.kind === "crown") playSound("needle", 70, () => sound.tone(1400, 0.04, "triangle", 0.08, 900));
        else if (e.kind === "brain" || e.kind === "rosette") playSound("brain", 150, () => sound.tone(120, 0.18, "sine", 0.3, 60));
        else if (e.kind === "fan") playSound("fan", 200, () => sound.noise(0.18, 900, 0.12));
        else playSound("lantern", 150, () => sound.tone(880, 0.08, "sine", 0.1, 1320));
        break;
      case "kill":
        burst(e.x, e.y, e.enemy === "maw" ? 30 : 8, e.enemy === "maw" ? "255,138,61" : "214,230,229", e.enemy === "maw" ? 140 : 60);
        floaters.push({ x: e.x, y: e.y - 10, text: `+${Math.round(ENEMIES[e.enemy].reward * (g.relics.includes("pearl") ? 1.25 : 1))}`, t: 0 });
        playSound("kill", 60, () => sound.tone(520, 0.08, "triangle", 0.15, 780));
        if (e.enemy === "maw") reef.achieve(GAME, "maw-slayer");
        break;
      case "leak":
        heartHitT = 1;
        { const hp = cellCenter(map.heart); burst(hp.x, hp.y, 12, "255,77,94", 90); }
        playSound("leak", 120, () => sound.noise(0.35, 300, 0.5));
        break;
      case "grow": {
        const k = g.corals.find((x) => x.id === e.coral);
        if (k) toast(e.stage === 4 ? `Fused: ${FUSED[k.fused!].name}!` : `${CORALS[k.kind].name} grew to stage ${e.stage}`);
        if (e.stage === 3) reef.achieve(GAME, "full-bloom");
        if (e.stage === 4) reef.achieve(GAME, "fusion");
        sound.tone(660, 0.25, "sine", 0.25, 990);
        break;
      }
      case "boss":
        toast("A Dredge Maw follows the current…");
        sound.tone(70, 1.2, "sawtooth", 0.25, 50);
        break;
      case "waveClear": {
        const next = g.wave + 1;
        if (g.endless && g.wave >= 20) reef.achieve(GAME, "endless-20");
        const tide = tideFor(next) === "high" ? "High tide next: the side channel opens." : "Low tide next: a sandbar closes the side channel.";
        const rays = next === 4 ? " Oil Rays are coming. Only Lantern light reveals them." : "";
        const tip = g.wave === 3 && !g.corals.some((k) => k.stage > 1) ? " Tip: tap a coral to feed it. Grown corals hit much harder." : "";
        if (g.wave < WAVES || g.endless) toast(`Wave ${g.wave} held (+${e.bonus}). ${tide}${rays}${tip}`, tip ? 6000 : 4200);
        [523, 659, 784].forEach((f, i) => setTimeout(() => sound.tone(f, 0.18, "triangle", 0.25), i * 90));
        break;
      }
      case "won": finish(true); break;
      case "lost": finish(false); break;
    }
  }
  g.events.length = 0;
  if (g.offer && playing) showRelics();
  updateHud();
}

// ---------- HUD, panel, screens ----------
let hudSig = "";
function updateHud() {
  if (!g) return;
  const tide = shownTide();
  const sig = [g.pearls, g.lives, g.wave, g.inWave, tide, g.relics.length, g.won, g.lost].join("|");
  if (sig === hudSig) return;
  hudSig = sig;
  $("pearls").textContent = `◉ ${g.pearls}`;
  $("lives").textContent = `♥ ${g.lives}`;
  $("lives").classList.toggle("warn", g.lives <= 5);
  $("waveChip").textContent = g.endless ? `Wave ${g.wave} · endless` : `Wave ${g.wave}/${WAVES}`;
  const tc = $("tideChip");
  tc.textContent = `${g.inWave ? "" : "Next: "}${tide === "high" ? "High tide" : "Low tide"}`;
  tc.classList.toggle("high", tide === "high");
  const cw = $<HTMLButtonElement>("callWave");
  cw.hidden = !canCallWave(g) || !playing;
  cw.textContent = g.wave === 0 ? "Call the first wave" : `Call wave ${g.wave + 1}`;
  const owned = $("owned");
  owned.replaceChildren(...g.relics.map((r) => { const i = new Image(); i.src = SPRITE_URL[RELICS[r].icon]; i.alt = RELICS[r].name; i.title = `${RELICS[r].name}: ${RELICS[r].text}`; return i; }));
  renderPanel();
}

let panelSig = "";
function renderPanel() {
  const panel = $("panel");
  if (!g || !selected || !playing) { panel.hidden = true; panelSig = ""; return; }
  const k = coralAt(g, selected);
  const sig = k ? `c${k.id}|${k.stage}|${k.fused}|${Math.floor(k.xp / 10)}|${g.pearls >= feedCost(k)}|${!!fusePartner(g, k)}|${k.kills}` : `s${selected.x},${selected.y}|${KINDS.map((x) => g!.pearls >= CORALS[x].cost).join()}`;
  if (sig === panelSig && !panel.hidden) return;
  panelSig = sig;
  panel.hidden = false;
  panel.className = `panel ${selected.x < COLS / 2 ? "right" : "left"}`;
  panel.replaceChildren();
  const h = (tag: string, text: string) => { const el = document.createElement(tag); el.textContent = text; return el; };
  const btn = (label: string, fn: () => void, disabled = false, cls = "btn") => { const b = document.createElement("button"); b.className = cls; b.textContent = label; b.disabled = disabled; b.addEventListener("click", fn); return b; };

  if (!k) {
    panel.append(h("h3", "Plant coral"), h("p", "Pick a coral for this socket. Keys 1–4."));
    const grid = document.createElement("div");
    grid.className = "plant";
    KINDS.forEach((kind, i) => {
      const d = CORALS[kind];
      const b = document.createElement("button");
      b.className = "btn";
      b.disabled = g!.pearls < d.cost;
      b.title = d.blurb;
      b.setAttribute("aria-label", `${i + 1}: ${d.name}, ${d.cost} pearls. ${d.blurb}`);
      const img = new Image(); img.src = SPRITE_URL[`${KIND_FILE[kind]}-1`]; img.alt = "";
      const s = document.createElement("small"); s.textContent = `◉ ${d.cost}`;
      b.append(img, d.name, s);
      b.addEventListener("click", () => doPlant(kind));
      b.addEventListener("pointerenter", () => { previewKind = kind; });
      b.addEventListener("focus", () => { previewKind = kind; });
      b.addEventListener("pointerleave", () => { previewKind = null; });
      grid.append(b);
    });
    panel.append(grid);
    return;
  }
  const st = stats(g, k);
  const name = k.fused ? FUSED[k.fused].name : CORALS[k.kind].name;
  panel.append(h("h3", k.fused ? `${name} · fused` : `${name} · stage ${k.stage}`), h("p", k.fused ? FUSED[k.fused].blurb : CORALS[k.kind].blurb));
  if (!k.fused && k.stage < 3) {
    const bar = document.createElement("div"); bar.className = "xp";
    const lo = STAGE_XP[k.stage - 1], hi = STAGE_XP[k.stage];
    const fill = document.createElement("i"); fill.style.width = `${Math.min(100, ((k.xp - lo) / (hi - lo)) * 100)}%`;
    bar.append(fill); bar.title = "Growth"; panel.append(bar);
  }
  panel.append(h("p", `Hits ${Math.round(st.dmg)} · reach ${(st.range / TILE).toFixed(1)} · ${k.kills} driven off`));
  const row = document.createElement("div"); row.className = "row"; row.style.justifyContent = "flex-start";
  const fc = feedCost(k);
  if (fc) row.append(btn(`Feed ◉ ${fc}`, () => { if (g && feed(g, k.id)) { sound.tone(660, 0.2, "sine", 0.2, 990); updateHud(); renderPanel(); } }, g.pearls < fc, "btn primary"));
  const partner = fusePartner(g, k);
  if (partner) row.append(btn("Fuse", () => { if (g && fuse(g, k.id)) { updateHud(); renderPanel(); } }, false, "btn primary"));
  row.append(btn(`Uproot +${refund(k)}`, () => { if (g && uproot(g, k.id)) { sound.noise(0.2, 600, 0.2); updateHud(); selected = null; renderPanel(); } }));
  row.append(btn("Close", () => { selected = null; renderPanel(); }, false, "btn ghost"));
  panel.append(row);
  if (!partner && !k.fused && k.stage === 3) panel.append(h("p", "Grow another of these next to it to fuse them."));
}

function doPlant(kind: Kind) {
  if (!g || !selected || coralAt(g, selected)) return;
  if (plant(g, selected, kind)) {
    { const p = cellCenter(selected); burst(p.x, p.y, 10, "201,164,92", 50); }
    sound.tone(440, 0.15, "triangle", 0.25, 660);
    previewKind = null;
    updateHud();
    panelSig = "";
    renderPanel();
  } else toast("Not enough pearls");
}

let toastTimer = 0;
function toast(msg: string, ms = 2200) {
  const el = $("toast");
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => { el.hidden = true; }, ms);
}

const SCREENS = ["menu", "how", "settings", "paused", "relic", "over"];
function show(id: string | null) {
  for (const s of SCREENS) $(s).hidden = s !== id;
  $("topbar").hidden = id !== null;
  hudSig = "";
  if (id !== null) { $("panel").hidden = true; $("callWave").hidden = true; }
  else updateHud();
  if (id === "menu") renderMaps();
  (id ? $(id).querySelector<HTMLButtonElement>(".btn.primary, .map, .relic, .btn") : null)?.focus({ preventScroll: true });
}

function renderMaps() {
  const s = store.get();
  const box = $("maps");
  box.replaceChildren();
  MAPS.forEach((m, i) => {
    const unlocked = i === 0 || (s.stars[MAPS[i - 1].id] ?? 0) > 0;
    const b = document.createElement("button");
    b.className = "map";
    b.disabled = !unlocked;
    const img = new Image(); img.src = PAINT_URL[m.bg]; img.alt = "";
    const d = document.createElement("div");
    const t = document.createElement("b"); t.textContent = m.name;
    const st = s.stars[m.id] ?? 0;
    const p = document.createElement("span"); p.className = "pips"; p.textContent = unlocked ? "★".repeat(st) + "☆".repeat(3 - st) : "🔒 Clear the map before";
    const sm = document.createElement("small"); sm.textContent = m.blurb + (s.endlessBest[m.id] ? ` Endless best: wave ${s.endlessBest[m.id]}.` : "");
    d.append(t, p, sm);
    b.append(img, d);
    b.addEventListener("click", () => start(m));
    box.append(b);
  });
}

function showRelics() {
  if (!g?.offer) return;
  playing = false;
  const box = $("relicCards");
  box.replaceChildren();
  for (const id of g.offer) {
    const r = RELICS[id];
    const b = document.createElement("button");
    b.className = "relic";
    const img = new Image(); img.src = SPRITE_URL[r.icon]; img.alt = "";
    const t = document.createElement("b"); t.textContent = r.name;
    const s = document.createElement("small"); s.textContent = r.text;
    b.append(img, t, s);
    b.addEventListener("click", () => {
      if (!g) return;
      takeRelic(g, id);
      sound.tone(392, 0.5, "sine", 0.3, 784);
      playing = true;
      show(null);
      toast(`${r.name}: ${r.text}`);
    });
    box.append(b);
  }
  show("relic");
}

function finish(won: boolean) {
  if (!g) return;
  playing = false;
  selected = null;
  const s = store.get();
  const next = { ...s, stars: { ...s.stars }, endlessBest: { ...s.endlessBest } };
  let title = won ? "The reef holds" : "The Heart goes dark";
  let sub = "";
  if (won) {
    const ratio = g.lives / g.maxLives;
    const stars = ratio >= 0.9 ? 3 : ratio >= 0.5 ? 2 : 1;
    next.stars[map.id] = Math.max(next.stars[map.id] ?? 0, stars);
    reef.achieve(GAME, "reef-holds");
    if (stars === 3) reef.achieve(GAME, "untouched");
    if (map === MAPS[MAPS.length - 1]) reef.achieve(GAME, "citadel");
    sub = `${map.name} cleared · ${"★".repeat(stars)}${"☆".repeat(3 - stars)}`;
    const i = MAPS.indexOf(map);
    if (i < MAPS.length - 1 && !(s.stars[map.id] > 0)) sub += ` · ${MAPS[i + 1].name} unlocked`;
    [523, 659, 784, 1046].forEach((f, k) => setTimeout(() => sound.tone(f, 0.3, "triangle", 0.3), k * 120));
  } else {
    if (g.endless) { title = "The endless tide wins"; next.endlessBest[map.id] = Math.max(next.endlessBest[map.id] ?? 0, g.wave); sub = `Endless best on ${map.name}: wave ${next.endlessBest[map.id]}`; }
    else sub = `Wave ${g.wave} of ${WAVES} on ${map.name}. Try a different tide plan.`;
    sound.tone(200, 1, "sine", 0.3, 60);
  }
  store.set(next);
  $("overTitle").textContent = title;
  $("overSub").textContent = sub;
  $("overWave").textContent = String(g.wave);
  $("overKills").textContent = String(g.kills);
  $("overLives").textContent = String(g.lives);
  $("endlessBtn").hidden = !won;
  $("feedback").hidden = !reef.connected;
  reef.send({ type: "score", game: GAME, mode: `${map.id}${g.endless ? "-endless" : ""}`, value: g.wave * 100 + g.lives, label: `${map.name} · wave ${g.wave} · ${g.lives} lives` });
  setTimeout(() => show("over"), 600);
}

// ---------- input ----------
function cellAt(clientX: number, clientY: number): Pt | null {
  const p = stage.toWorld(clientX, clientY);
  const c = { x: Math.floor(p.x / TILE), y: Math.floor((p.y - OY) / TILE) };
  return c.x >= 0 && c.x < COLS && c.y >= 0 && c.y < ROWS ? c : null;
}
host.addEventListener("pointerdown", (e) => {
  if ((e.target as HTMLElement).closest(".screen, .topbar, .panel, .wavebtn")) return;
  sound.unlock();
  if (!g || !playing) return;
  const c = cellAt(e.clientX, e.clientY);
  selected = c && (coralAt(g, c) || isSocket(g, c)) ? c : null;
  previewKind = null;
  panelSig = "";
  renderPanel();
});
host.addEventListener("pointermove", (e) => { hover = e.pointerType === "mouse" ? cellAt(e.clientX, e.clientY) : null; });
window.addEventListener("keydown", (e) => {
  if (!g) return;
  const onScreen = SCREENS.some((s) => !$(s).hidden);
  if (e.code === "Escape") {
    if (!$("paused").hidden) { playing = true; show(null); }
    else if (!onScreen && selected) { selected = null; renderPanel(); }
    else if (!onScreen) { playing = false; show("paused"); }
    return;
  }
  if (onScreen) return;
  if (e.code === "Space") { e.preventDefault(); doCallWave(); }
  else if (e.code === "KeyF") cycleSpeed();
  else if (/^Digit[1-4]$/.test(e.code) && selected && !coralAt(g, selected)) doPlant(KINDS[Number(e.code.slice(5)) - 1]);
});
reef.onPause(() => { if (playing) { playing = false; show("paused"); } });

function doCallWave() {
  if (!g || !canCallWave(g)) return;
  callWave(g, rand);
  sound.tone(196, 0.4, "triangle", 0.3, 294);
  hudSig = "";
  updateHud();
}
function cycleSpeed() {
  speed = speed === 1 ? 2 : speed === 2 ? 3 : 1;
  $("speedBtn").textContent = `${speed}×`;
}

// ---------- buttons ----------
$("callWave").addEventListener("click", doCallWave);
$("speedBtn").addEventListener("click", cycleSpeed);
$("pauseBtn").addEventListener("click", () => { playing = false; show("paused"); });
$("resume").addEventListener("click", () => { playing = true; show(null); });
$("restart").addEventListener("click", () => start(map));
$("toMenu").addEventListener("click", () => { playing = false; g = null; show("menu"); });
$("again").addEventListener("click", () => start(map));
$("overMenu").addEventListener("click", () => { playing = false; g = null; show("menu"); });
$("endlessBtn").addEventListener("click", () => {
  if (!g) return;
  g.endless = true;
  g.won = false;
  playing = true;
  show(null);
  toast("Endless tide: how long can the Heart hold?");
});
$("howBtn").addEventListener("click", () => show("how"));
$("howDone").addEventListener("click", () => { store.set({ ...store.get(), seenHow: true }); show("menu"); });
$("settingsBtn").addEventListener("click", () => show("settings"));
$("settingsDone").addEventListener("click", () => show("menu"));
$("feedback").addEventListener("click", () => {
  if (!g) return;
  reef.send({ type: "feedback", game: GAME, context: { map: map.id, wave: g.wave, lives: g.lives, relics: g.relics.join(",") || "none", version: VERSION } });
  toast("Opening feedback on The Reef");
});
const opts = [["optSound", "sound"], ["optMotion", "reducedMotion"], ["optRanges", "ranges"]] as const;
for (const [id, key] of opts) {
  const el = $<HTMLInputElement>(id);
  el.checked = store.get()[key];
  el.addEventListener("change", () => {
    store.set({ ...store.get(), [key]: el.checked });
    if (key === "sound") sound.setMuted(!el.checked);
  });
}

if (import.meta.env.DEV) (window as unknown as { __rw: unknown }).__rw = { get g() { return g; }, start: (i: number) => start(MAPS[i]), plant: (x: number, y: number, k: Kind) => g && plant(g, { x, y }, k), call: doCallWave, set speed(v: number) { speed = v; } };

// ---------- boot ----------
reef.captureErrors(GAME);
(async () => {
  [art, paint] = await Promise.all([loadImages(SPRITE_URL), loadImages(PAINT_URL)]);
  show("menu");
  reef.send({ type: "ready", game: GAME, version: VERSION });
  runLoop(tick, draw);
  // Keep the HUD honest while waves run (pearls tick up on kills).
  setInterval(updateHud, 200);
})();
