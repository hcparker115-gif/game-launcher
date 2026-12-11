// Small shared toolkit for Reef Originals: canvas sizing, fixed-step loop,
// seeded randomness, saves and synthesized sound. No dependencies.

/** A canvas with a fixed logical size, scaled to fit its container (letterboxed). */
export class Stage {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  scale = 1;
  dpr = 1;
  offX = 0;
  offY = 0;
  constructor(readonly host: HTMLElement, readonly w: number, readonly h: number) {
    this.canvas = document.createElement("canvas");
    this.canvas.className = "stage";
    host.prepend(this.canvas);
    const ctx = this.canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("Canvas 2D is not available");
    this.ctx = ctx;
    new ResizeObserver(() => this.fit()).observe(host);
    this.fit();
  }
  fit() {
    const r = this.host.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.round(r.width * this.dpr));
    this.canvas.height = Math.max(1, Math.round(r.height * this.dpr));
    this.scale = Math.min(r.width / this.w, r.height / this.h);
    this.offX = (r.width - this.w * this.scale) / 2;
    this.offY = (r.height - this.h * this.scale) / 2;
  }
  /** Draw in logical units: call before drawing the world. */
  begin() {
    const { ctx, dpr } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.translate(this.offX, this.offY);
    ctx.scale(this.scale, this.scale);
  }
  /** Draw in raw screen pixels (for full-window backdrops). */
  screen() {
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    return { w: this.canvas.width / this.dpr, h: this.canvas.height / this.dpr };
  }
  /** Screen point (CSS px relative to the host) to logical coordinates. */
  toWorld(clientX: number, clientY: number) {
    const r = this.host.getBoundingClientRect();
    return { x: (clientX - r.left - this.offX) / this.scale, y: (clientY - r.top - this.offY) / this.scale };
  }
}

/** Fixed 120 Hz simulation with interpolation-free rendering; pauses when hidden. */
export function runLoop(step: (dt: number) => void, draw: () => void) {
  const DT = 1 / 120;
  let acc = 0;
  let last = performance.now();
  let running = true;
  const frame = (now: number) => {
    if (!running) return;
    acc += Math.min(0.1, (now - last) / 1000);
    last = now;
    while (acc >= DT) {
      step(DT);
      acc -= DT;
    }
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  document.addEventListener("visibilitychange", () => {
    last = performance.now();
    acc = 0;
  });
  return { stop: () => { running = false; } };
}

/** Deterministic PRNG (mulberry32). Same seed, same run. */
export function rng(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (lo: number, hi: number) => lo + (hi - lo) * next(),
    int: (lo: number, hi: number) => Math.floor(lo + (hi - lo + 1) * next()),
    pick: <T>(arr: readonly T[]) => arr[Math.floor(next() * arr.length)],
    chance: (p: number) => next() < p,
  };
}
export type Rng = ReturnType<typeof rng>;

/** Today's date as a seed (local time), e.g. 20261210. */
export function dailySeed(d = new Date()) {
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

// On The Reef the game runs in a sandboxed frame with no storage of its own. The
// player page hands saves in through the URL hash (#reef-save=<json>) and keeps
// whatever the game posts back, so progress survives between visits.
const bridged: Record<string, string> | null = (() => {
  try {
    if (window.parent === window) return null;
    const m = /[#&]reef-save=([^&]*)/.exec(location.hash);
    const v = m ? JSON.parse(decodeURIComponent(m[1])) : {};
    return v && typeof v === "object" ? v : {};
  } catch { return {}; }
})();

function storageGet(k: string): string | null {
  try { return localStorage.getItem(k); } catch { return bridged?.[k] ?? null; }
}
function storageSet(k: string, v: string) {
  try { localStorage.setItem(k, v); return; } catch { /* sandboxed: use the bridge */ }
  if (!bridged) return;
  bridged[k] = v;
  try { window.parent.postMessage({ type: "reef-save", key: k, value: v }, "*"); } catch { /* ignore */ }
}

/** localStorage that never throws (private mode, blocked storage, Reef sandbox). */
export function save<T>(key: string, fallback: T) {
  const k = `reef-originals:${key}`;
  let value: T = fallback;
  try {
    const raw = storageGet(k);
    if (raw) value = { ...fallback, ...JSON.parse(raw) };
  } catch { /* corrupt save: start fresh */ }
  return {
    get: () => value,
    set(next: T) {
      value = next;
      storageSet(k, JSON.stringify(next));
    },
  };
}

/** A mood for the ambient music: chords are lists of scale degrees (7+ means an octave up). */
export type MusicTheme = { root: number; scale: number[]; chords: number[][]; bpm: number; rest?: number; brightness?: number };

/** Tiny WebAudio synth for effects. Starts on the first user gesture. */
export class Sound {
  private ac: AudioContext | null = null;
  private master: GainNode | null = null;
  muted = false;
  unlock() {
    if (this.ac) { void this.ac.resume(); return; }
    try {
      this.ac = new AudioContext();
      this.master = this.ac.createGain();
      this.master.gain.value = this.muted ? 0 : 0.35;
      this.master.connect(this.ac.destination);
    } catch { this.ac = null; }
    if (this.pendingTheme) this.playMusic(this.pendingTheme);
  }
  setMuted(m: boolean) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.35;
  }

  // ---- Generative ambient music: slow pad chords with a sparse plucked melody. ----
  private music: { gain: GainNode; timer: number; theme: MusicTheme } | null = null;
  musicOn = true;
  /** Start (or switch to) a theme. Safe to call before unlock: it starts on the next unlock. */
  playMusic(theme: MusicTheme) {
    this.pendingTheme = theme;
    if (!this.ac || !this.master || !this.musicOn) return;
    if (this.music?.theme === theme) return;
    this.stopMusic();
    const ac = this.ac;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.0001, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(1, ac.currentTime + 2);
    const lp = ac.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = theme.brightness ?? 1400;
    gain.connect(lp).connect(this.master);
    const beat = 60 / theme.bpm;
    let next = ac.currentTime + 0.1;
    let n = 0;
    const note = (semi: number, octave: number) => theme.root * 2 ** ((semi + 12 * octave) / 12);
    const schedule = () => {
      while (next < ac.currentTime + 0.4) {
        const bar = Math.floor(n / 4) % theme.chords.length;
        const chord = theme.chords[bar].map((d) => theme.scale[d % theme.scale.length] + (d >= theme.scale.length ? 12 : 0));
        if (n % 4 === 0) for (const s of chord) this.voice(gain, note(s, 0), next, beat * 4.2, "sine", 0.05, 1.2);
        if (n % 4 === 0) this.voice(gain, note(chord[0], -1), next, beat * 4, "triangle", 0.05, 0.4);
        // Melody: a seeded walk over the scale, resting about a third of the time.
        const r = Math.sin(n * 12.9898 + theme.root) * 43758.5453;
        const rnd = r - Math.floor(r);
        if (rnd > (theme.rest ?? 0.35)) {
          const s = theme.scale[Math.floor(rnd * 997) % theme.scale.length];
          this.voice(gain, note(s, 1), next, beat * 1.6, "triangle", 0.035, 0.01);
        }
        next += beat;
        n++;
      }
    };
    schedule();
    this.music = { gain, timer: window.setInterval(schedule, 100), theme };
  }
  stopMusic() {
    if (!this.music || !this.ac) return;
    const { gain, timer } = this.music;
    clearInterval(timer);
    gain.gain.setTargetAtTime(0.0001, this.ac.currentTime, 0.4);
    setTimeout(() => gain.disconnect(), 2000);
    this.music = null;
  }
  setMusic(on: boolean) {
    this.musicOn = on;
    if (!on) this.stopMusic();
    else if (this.pendingTheme) this.playMusic(this.pendingTheme);
  }
  private pendingTheme: MusicTheme | null = null;
  private voice(out: AudioNode, freq: number, t: number, dur: number, type: OscillatorType, vol: number, attack: number) {
    const ac = this.ac!;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  /** A short tone: freq glides to `to` over `dur` seconds. */
  tone(freq: number, dur = 0.12, type: OscillatorType = "sine", vol = 0.5, to = freq) {
    const ac = this.ac;
    if (!ac || !this.master || this.muted) return;
    const t = ac.currentTime;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  /** Filtered noise burst (splashes, thuds). */
  noise(dur = 0.2, cutoff = 800, vol = 0.4) {
    const ac = this.ac;
    if (!ac || !this.master || this.muted) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const f = ac.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = cutoff;
    const g = ac.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(this.master);
    src.start();
  }
}

/** Load images (SVG or PNG) by name; missing ones resolve to null so games can fall back. */
export async function loadImages<K extends string>(urls: Record<K, string>): Promise<Record<K, HTMLImageElement | null>> {
  const entries = await Promise.all(
    (Object.entries(urls) as [K, string][]).map(
      ([k, url]) =>
        new Promise<[K, HTMLImageElement | null]>((res) => {
          const img = new Image();
          img.decoding = "async";
          img.onload = () => res([k, img]);
          img.onerror = () => res([k, null]);
          img.src = url;
        }),
    ),
  );
  return Object.fromEntries(entries) as Record<K, HTMLImageElement | null>;
}

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const prefersReducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
