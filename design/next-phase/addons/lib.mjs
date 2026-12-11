import { mkdirSync, writeFileSync } from "node:fs";
const ART = "../../../../web/public/art/";
mkdirSync(new URL("./frames/", import.meta.url), { recursive: true });

// ---------- icons ----------
const P = {
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  library: '<path d="M4 4h4v16H4zM10 4h4v16h-4zM16 5l3.5 1-3 14-3.5-1"/>',
  folder: '<path d="M3 6h6l2 2h10v11H3z"/>',
  upload: '<path d="M12 16V4m0 0-5 5m5-5 5 5M4 20h16"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9m-4 4 3 3"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-4 3.4-6 6.5-6s5.7 2 6.5 6M16 4.5a3.5 3.5 0 0 1 0 7M18 14c2 .8 3.2 2.8 3.5 6"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  shield: '<path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>',
  play: '<path d="M7 4.5v15l12-7.5z"/>',
  exit: '<path d="M15 18l-6-6 6-6"/>',
  cloud: '<path d="M7 18a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.4 1.5A3.8 3.8 0 0 1 17.5 18z"/><path d="m9.5 13.5 2 2 3.5-3.5"/>',
  flag: '<path d="M5 21V4m0 0h11l-2 4 2 4H5"/>',
  expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  chev: '<path d="m6 9 6 6 6-6"/>',
  megaphone: '<path d="M4 10v4h3l8 4V6L7 10zM18 9a4 4 0 0 1 0 6"/>',
  grid: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
  check: '<path d="m5 12 4 4 10-10"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  pin: '<path d="M9 4h6l-1 6 4 3H6l4-3zM12 13v8"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM5 5h3v3a3 3 0 0 1-3-3zM19 5h-3v3a3 3 0 0 0 3-3zM12 13v4M8 20h8"/>',
  map: '<path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
};
const i = (n, s = 18) => `<svg class="ico" viewBox="0 0 24 24" style="width:${s}px;height:${s}px">${P[n]}</svg>`;

// ---------- shared content ----------
const GAMES = [
  ["Reef Wardens", "Grow living coral to hold the Heart of the reef.", "card-reef-wardens", "Strategy"],
  ["Tidepool Merge", "Slide, merge and outlast the tide.", "card-tidepool-merge", "Puzzle"],
  ["Lantern Dive", "Steer Pip down a drowned trench.", "card-lantern-dive", "Arcade"],
  ["Shard Works", "Click it to make it.", "default-game-cover", "Clicker"],
];
const tile = ([t, d, art, g], extra = "") => `<div class="tile">
  <div class="img" style="background-image:url(${ART}${art}-1280.webp)"></div>
  <div class="badges"><span class="pill clean">${i("shield", 12)} Clean</span>${art !== "default-game-cover" ? `<span class="pill info">${i("play", 11)} Plays in browser</span>` : ""}</div>
  <div class="body"><p class="eyebrow" style="font-size:10px">Elf Harper · ${g}</p><h4>${t}</h4><p>${d}</p>${extra}</div></div>`;
const hero = (h = 430, pad = "56px 64px") => `<section style="position:relative;height:${h}px;border-radius:6px;overflow:hidden;border:1px solid var(--border)">
  <div class="art" style="position:absolute;inset:0;background-image:url(${ART}card-lantern-dive-1920.webp)"></div><div class="scrim" style="position:absolute;inset:0"></div>
  <div style="position:relative;height:100%;display:flex;flex-direction:column;justify-content:flex-end;padding:${pad}">
    <p class="eyebrow" style="color:var(--accent)">Reef Original · new daily boards</p>
    <h1 class="display silver" style="font-size:64px;margin:10px 0 8px">Lantern Dive</h1>
    <p style="font-size:18px;max-width:520px;color:#dfe8f6">Steer Pip down a drowned trench. Your light is your life.</p>
    <div style="display:flex;gap:12px;margin-top:22px"><span class="btn primary" style="height:46px;padding:0 22px">${i("play")} Play in browser</span><span class="btn" style="height:46px">View game</span><span class="pill clean" style="align-self:center">${i("shield", 12)} v1.1.1 · scanned Clean</span></div>
  </div></section>`;
const browse = (cols = 4, n = 4) => `<section style="margin-top:28px"><div style="display:flex;align-items:end;justify-content:space-between;margin-bottom:14px"><div><p class="eyebrow">Arcade catalog</p><h2 class="display" style="font-size:30px;margin-top:4px">Browse games</h2></div><div style="display:flex;gap:10px;align-items:center"><div class="search" style="width:260px;height:32px;font-size:13px">${i("search", 14)}<span>Search games</span></div><span class="pill">All genres ${i("chev", 12)}</span><span class="pill">Built with: any ${i("chev", 12)}</span><span class="pill info">Plays in browser</span></div></div>
  <div style="display:grid;grid-template-columns:repeat(${cols},1fr);gap:18px">${GAMES.slice(0, n).map((g) => tile(g)).join("")}</div></section>`;
const INBOX = [
  ["Needs your action", [
    ["ember", "flag", "Fix to confirm", "Lantern Dive v1.1.1", "“Pip clipped through a wreck spar.” The team says it's fixed.", '<span class="btn sm primary">' + i("check", 14) + " Fixed</span><span class=\"btn sm\">Still broken</span>"],
    ["accent", "play", "Playtest call", "Reef Wardens v1.2.0 · ~10 min", "Is wave 9 on Wreck Yard too hard now?", '<span class="btn sm">' + i("play", 13) + " Play test build</span>"],
  ]],
  ["Staff", [["warning", "shield", "2 releases waiting", "Tidepool Merge v1.2 · Shard Works v0.4", "Scans Clean. Needs a human check.", '<span class="btn sm">Open review desk</span>']]],
  ["Updates", [
    ["success", "check", "Release approved", "Tidepool Merge v1.1.1", "Now live for The Pod.", ""],
    ["muted", "chat", "@Elf in Shard Works · #testing", "Anisia · 4m", "“can you look at the save bug before tonight?”", ""],
  ]],
];
const inboxList = (compact = false) => INBOX.map(([h, items]) => `<p class="eyebrow" style="margin:${compact ? 14 : 18}px 0 8px">${h}</p>` + items.map(([c, ic, t, sub, body, act]) => `
  <div style="display:flex;gap:12px;padding:12px;border:1px solid var(--border);border-radius:5px;background:var(--surface-2);margin-bottom:8px">
    <span style="color:var(--${c});margin-top:2px">${i(ic, 18)}</span>
    <div style="min-width:0;flex:1"><p style="font-weight:600;font-size:14px">${t}</p><p class="mono" style="font-size:11.5px;color:var(--muted)">${sub}</p>${compact ? "" : `<p style="font-size:13px;color:var(--muted);margin-top:4px">${body}</p>`}${act && !compact ? `<div style="display:flex;gap:8px;margin-top:9px">${act}</div>` : ""}</div></div>`).join("")).join("");
const user = (role = true) => `<div style="display:flex;align-items:center;gap:10px"><span class="avatar">EH</span>${role ? `<div style="line-height:1.2"><p style="font-weight:600;font-size:14px;white-space:nowrap">Elf Harper</p><p class="mono" style="font-size:11px;color:var(--ember)">Reef owner</p></div>` : ""}</div>`;
const bell = (n = 4) => `<span style="position:relative;display:inline-flex" class="btn" aria-label="Inbox">${i("bell")} Inbox<span class="dot">${n}</span></span>`;
const search = (w = 380, label = "Search Reef") => `<div class="search" style="width:${w}px">${i("search", 16)}<span>${label}</span><span class="kbd">Ctrl K</span></div>`;
const cont = () => `<span class="btn" style="gap:10px;padding-left:6px"><span style="width:44px;height:26px;border-radius:3px;background:url(${ART}card-lantern-dive-640.webp) center/cover"></span><span style="line-height:1.15;text-align:left"><span class="eyebrow" style="font-size:9px;display:block">Continue</span>Lantern Dive</span></span>`;
const notice = (tone = "info") => `<div style="display:flex;align-items:center;gap:12px;height:40px;padding:0 28px;border-bottom:1px solid var(--border);background:var(--info-bg);color:var(--accent);font-size:14px">${i("megaphone", 16)}<b style="font-weight:600">Staff notice</b><span style="color:#cfe3ff">Playtest night tonight at 8pm. The site restarts for 2 minutes at 7:55.</span><span style="margin-left:auto;text-decoration:underline">Read</span></div>`;
const gameCanvas = (style) => `<div class="game" style="position:absolute;${style}"><div style="position:absolute;inset:0;background:radial-gradient(circle at 50% 42%,transparent 0,transparent 18%,rgb(2 6 12 / .55) 60%)"></div>
  <div class="mono" style="position:absolute;left:28px;top:22px;color:#e8f1ff;font-size:15px;text-shadow:0 1px 3px #000">DEPTH 342 m · PEARLS ×6</div>
  <div class="mono" style="position:absolute;right:28px;top:22px;color:#e8f1ff;font-size:12px;opacity:.7">sandboxed game · iframe</div></div>`;
const cloud = (s = "Saved") => `<span style="display:inline-flex;align-items:center;gap:7px;color:var(--success);font-size:13.5px">${i("cloud", 17)} Reef Cloud · ${s}</span>`;
const phone = (inner, pos, label) => `<div class="phone" style="${pos}"><div class="scale">${inner}</div></div><div class="mono" style="position:absolute;${pos.replace(/top:\s*(\d+)px/, (m, t) => `top:${+t + 632}px`)};width:300px;text-align:center;font-size:11px;letter-spacing:.12em;color:var(--brass);text-transform:uppercase">${label}</div>`;
const phoneTop = (right) => `<div style="display:flex;align-items:center;justify-content:space-between;height:60px;padding:0 16px;border-bottom:1px solid var(--border);background:#0b121d"><span class="brand" style="font-size:15px"><span class="crest" style="width:24px;height:24px"></span><span class="silver">Reef</span></span>${right}</div>`;
const phoneBody = (top = 60, bottom = 76) => `<div style="position:absolute;left:0;right:0;top:${top}px;bottom:${bottom}px;overflow:hidden;padding:14px 16px">
  <div style="height:190px;border-radius:6px;background:url(${ART}card-lantern-dive-1280.webp) center/cover;position:relative"><div class="scrim" style="position:absolute;inset:0;border-radius:6px"></div><div style="position:absolute;left:14px;bottom:12px"><h3 class="display silver" style="font-size:30px">Lantern Dive</h3><span class="btn sm primary" style="margin-top:8px">${i("play", 13)} Play</span></div></div>
  <h3 class="display" style="font-size:20px;margin:18px 0 10px">Browse games</h3>${GAMES.slice(0, 2).map((g) => tile(g)).join('<div style="height:12px"></div>')}</div>`;
const tabbar = (items, active = 0) => `<div style="position:absolute;left:0;right:0;bottom:0;height:76px;padding-bottom:14px;display:grid;grid-template-columns:repeat(${items.length},1fr);border-top:1px solid var(--border);background:rgb(11 18 29 / .96)">${items.map(([ic, l, n], k) => `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:11px;font-weight:600;color:${k === active ? "var(--accent)" : "var(--muted)"};position:relative">${k === active ? '<span style="position:absolute;top:0;width:28px;height:2px;background:var(--accent)"></span>' : ""}<span style="position:relative">${i(ic, 22)}${n ? `<span class="dot" style="top:-6px;right:-10px">${n}</span>` : ""}</span>${l}</div>`).join("")}</div>`;

export const page = (name, title, body, extraCss = "") => {
  writeFileSync(new URL(`./frames/${name}.html`, import.meta.url), `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title><link rel="stylesheet" href="../../hud/kit.css"><style>${extraCss}</style></head><body>${body}<div class="label-tag">${title}</div></body></html>`);
};
Object.assign(P, {
  note: '<path d="M5 3h10l4 4v14H5z"/><path d="M15 3v4h4M8 12h8M8 16h5"/>',
  cam: '<path d="M3 7h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13" r="4"/>',
  cal: '<path d="M4 5h16v15H4zM4 10h16M8 3v4M16 3v4"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  branch: '<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="8" r="2"/><path d="M6 7v10M18 10c0 4-6 3-11.5 7.5"/>',
  phone: '<path d="M7 2h10v20H7zM11 18h2"/>',
  pad: '<path d="M6 8h12a4 4 0 0 1 4 4v1a4 4 0 0 1-7 2.6L14 14h-4l-1 1.6A4 4 0 0 1 2 13v-1a4 4 0 0 1 4-4z"/><path d="M7 11v3M5.5 12.5h3M16 12h.01M18 13.5h.01"/>',
  kb: '<path d="M2 6h20v12H2zM6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  tv: '<path d="M3 5h18v12H3zM8 21h8"/>',
  book: '<path d="M4 4h7a3 3 0 0 1 3 3v14a2 2 0 0 0-2-2H4zM20 4h-5a3 3 0 0 0-3 3"/>',
  chart: '<path d="M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8"/>',
  badge: '<circle cx="12" cy="9" r="6"/><path d="m8.5 14-1.5 7 5-3 5 3-1.5-7"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  dot: '<circle cx="12" cy="12" r="4" fill="currentColor"/>',
});
const mastNav = (active, staff) => ["Discover", "Library", "Workshop ▾", ...(staff ? ["Staff ▾"] : [])].map((l, k) => `<span style="position:relative;height:64px;display:flex;align-items:center;padding:0 14px;font-weight:600;font-size:14.5px;color:${k === active ? "var(--text)" : "var(--muted)"}">${l.replace("▾", i("chev", 13))}${k === 3 ? '<span class="dot" style="position:static;margin-left:6px;background:var(--warning)">2</span>' : ""}${k === active ? '<span style="position:absolute;left:14px;right:14px;bottom:0;height:2px;background:var(--accent)"></span>' : ""}</span>`).join("");
export const masthead = (active = 0, staff = true) => `<header style="display:flex;align-items:center;gap:8px;height:64px;padding:0 28px;border-bottom:1px solid var(--border);background:#0b121d">
  <span class="brand" style="margin-right:22px"><span class="crest"></span><span class="silver">The Reef</span></span>${mastNav(active, staff)}
  <div style="margin-left:auto;display:flex;align-items:center;gap:12px">${cont()}${search(360)}${bell(2)}${user()}</div></header>`;
export const strip = (right = "", v = "v1.1.1") => `<header style="display:flex;align-items:center;gap:18px;height:48px;padding:0 20px;border-bottom:1px solid #5b4a26;background:#0b121d">
  <span class="btn sm">${i("exit", 15)} Exit</span><span class="display" style="font-size:17px">Lantern Dive</span><span class="mono" style="font-size:12px;color:var(--muted)">${v}</span>
  <span style="margin-left:24px">${cloud()}</span><div style="margin-left:auto;display:flex;gap:8px;align-items:center">${right}<span class="btn sm">${i("flag", 14)} Report a problem</span><span class="btn sm">${i("expand", 14)} Fullscreen</span><span class="btn sm">${i("more", 15)}</span><span class="btn sm" style="position:relative">${i("bell", 15)}<span class="dot">2</span></span></div></header>`;
export const addon = (n, name, from) => `<div style="position:absolute;left:24px;bottom:14px;z-index:50;display:flex;gap:10px;align-items:center;background:rgb(9 14 23 / .88);border:1px solid #5b4a26;border-radius:3px;padding:5px 12px"><span class="mono" style="color:var(--brass);font-size:12px;letter-spacing:.12em">ADD-ON ${String(n).padStart(2, "0")}</span><span style="font-weight:600;font-size:13px">${name}</span><span class="mono" style="color:var(--muted);font-size:11.5px">from ${from}</span></div>`;
export { ART, P, i, GAMES, tile, hero, browse, user, bell, search, cont, notice, gameCanvas, cloud, phone, phoneTop, tabbar };
