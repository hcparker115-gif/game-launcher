// Generates the 10 HUD mockup frames (5 layouts x browse/play) into ./frames.
// Render: node render.mjs  (Edge headless, 1920x1080 @2x = 3840x2160)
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

const page = (name, title, body, extraCss = "", top = false) => {
  writeFileSync(new URL(`./frames/${name}.html`, import.meta.url), `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title><link rel="stylesheet" href="../kit.css"><style>${extraCss}</style></head><body>${body}<div class="label-tag${top ? " top" : ""}">${title}</div></body></html>`);
};

// ============ 1. SOUNDINGS ============
const mastNav = (active) => ["Discover", "Library", "Workshop ▾", "The Pod ▾", "Staff ▾"].map((l, k) => `<span style="position:relative;height:64px;display:flex;align-items:center;padding:0 14px;font-weight:600;font-size:14.5px;color:${k === active ? "var(--text)" : "var(--muted)"}">${l.replace("▾", i("chev", 13))}${k === 4 ? '<span class="dot" style="position:static;margin-left:6px;background:var(--warning)">2</span>' : ""}${k === active ? '<span style="position:absolute;left:14px;right:14px;bottom:0;height:2px;background:var(--accent)"></span>' : ""}</span>`).join("");
const masthead = (active = 0) => `<header style="display:flex;align-items:center;gap:8px;height:64px;padding:0 28px;border-bottom:1px solid var(--border);background:#0b121d">
  <span class="brand" style="margin-right:22px"><span class="crest"></span><span class="silver">The Reef</span></span>${mastNav(active)}
  <div style="margin-left:auto;display:flex;align-items:center;gap:12px">${cont()}${search(360)}${bell()}${user()}</div></header>`;
page("1a-soundings-browse", "1 · Soundings — browsing, inbox open", `${masthead(0)}${notice()}
  <main style="max-width:1640px;margin:0 auto;padding:26px 40px">${hero(420)}${browse(4)}</main>
  <div style="position:absolute;inset:104px 0 0 0;background:rgb(4 8 14 / .45)"></div>
  <aside class="card" style="position:absolute;right:24px;top:72px;width:430px;bottom:24px;padding:20px 20px;background:var(--surface-1);box-shadow:0 22px 96px rgb(0 0 0 / .6);overflow:hidden">
    <div style="display:flex;align-items:center;justify-content:space-between"><h3 class="display" style="font-size:24px">Inbox</h3><span class="mono" style="color:var(--muted);font-size:12px">Mark all read · ${i("x", 16)}</span></div>${inboxList()}</aside>`);
page("1b-soundings-play", "1 · Soundings — playing (phone: browsing)", `
  <header style="display:flex;align-items:center;gap:18px;height:48px;padding:0 20px;border-bottom:1px solid #5b4a26;background:#0b121d">
    <span class="btn sm">${i("exit", 15)} Exit</span><span class="display" style="font-size:17px">Lantern Dive</span><span class="mono" style="font-size:12px;color:var(--muted)">v1.1.1</span>
    <span style="margin-left:24px">${cloud()}</span>
    <div style="margin-left:auto;display:flex;gap:10px;align-items:center"><span class="pill info">${i("megaphone", 12)} Staff notice</span><span class="btn sm">${i("flag", 14)} Report a problem</span><span class="btn sm">${i("expand", 14)} Fullscreen</span><span class="btn sm" aria-label="More">${i("more", 14)}</span><span style="position:relative" class="btn sm">${i("bell", 14)}<span class="dot">4</span></span></div></header>
  ${gameCanvas("left:0;right:0;top:48px;bottom:0")}
  ${phone(`${phoneTop(`<div style="display:flex;gap:14px;align-items:center;color:var(--muted)">${i("search", 22)}<span style="position:relative">${i("bell", 22)}<span class="dot">4</span></span><span class="avatar" style="width:30px;height:30px;font-size:11px">EH</span></div>`)}${phoneBody()}${tabbar([["compass", "Discover"], ["library", "Library"], ["folder", "Workshop"], ["more", "More", ""]])}`, "right:64px;top:150px", "Phone · same masthead, bottom tabs")}`);

// ============ 2. COMMAND RAIL ============
const railItem = (ic, l, act, n) => `<div style="position:relative;display:flex;align-items:center;gap:13px;height:42px;padding:0 12px;border-radius:4px;font-weight:600;font-size:14px;${act ? "background:linear-gradient(90deg,#162c43,transparent);color:var(--text)" : "color:var(--muted)"}">${act ? '<span style="position:absolute;left:0;top:9px;bottom:9px;width:2px;background:var(--accent)"></span>' : ""}${i(ic, 19)}<span>${l}</span>${n ? `<span class="dot" style="position:static;margin-left:auto;${n.bg ?? ""}">${n.v}</span>` : ""}</div>`;
const jump = (art, t, sub) => `<div style="display:flex;gap:10px;align-items:center;padding:6px 8px;border-radius:4px"><span style="width:52px;height:30px;border-radius:3px;background:url(${ART}${art}-640.webp) center/cover;flex:none"></span><div style="line-height:1.2;min-width:0"><p style="font-size:13px;font-weight:600">${t}</p><p class="mono" style="font-size:10.5px;color:var(--muted)">${sub}</p></div></div>`;
const hudbar = (left) => `<header style="display:flex;align-items:center;gap:14px;height:64px;padding:0 32px;border-bottom:1px solid var(--border)">${left}<div style="margin-left:auto;display:flex;align-items:center;gap:12px">${search(440)}${cont()}${bell()}${user(false)}</div></header>`;
page("2a-rail-browse", "2 · Command Rail — rail pinned open", `
  <aside style="position:absolute;left:0;top:0;bottom:0;width:272px;border-right:1px solid var(--border);background:#0b121d;padding:22px 14px;display:flex;flex-direction:column">
    <span class="brand" style="margin:0 6px 26px"><span class="crest"></span><span class="silver">The Reef</span></span>
    <p class="eyebrow" style="margin:0 12px 6px">Play</p>${railItem("compass", "Discover", true)}${railItem("library", "Library")}
    <p class="eyebrow" style="margin:18px 12px 6px">Workshop</p>${railItem("folder", "Projects")}${railItem("upload", "Publish")}${railItem("key", "Access keys")}
    <p class="eyebrow" style="margin:18px 12px 6px">The Pod</p>${railItem("chat", "Chat", false, { v: 1, bg: "background:var(--accent);color:#071423" })}${railItem("users", "Members")}${railItem("shield", "Staff desk", false, { v: 2, bg: "background:var(--warning)" })}
    <p class="eyebrow" style="margin:20px 12px 6px">Jump back in</p>${jump("card-lantern-dive", "Lantern Dive", "played 2h ago · 41m")}${jump("card-reef-wardens", "Reef Wardens", "test build · playtest")}${jump("default-game-cover", "Shard Works", "your project · 3 open reports")}
    <div style="margin-top:auto;display:flex;align-items:center;gap:10px;border-top:1px solid var(--border);padding:14px 6px 0">${user()}<span style="margin-left:auto;color:var(--muted)">${i("pin", 17)}</span></div></aside>
  <div style="position:absolute;left:272px;right:0;top:0;bottom:0">${hudbar(`<p style="font-size:14px;color:var(--muted)">The Pod / <b style="color:var(--text)">Discover</b></p>`)}
    <div style="display:flex;align-items:center;gap:12px;height:38px;padding:0 32px;background:var(--info-bg);color:var(--accent);font-size:13.5px;border-bottom:1px solid var(--border)">${i("megaphone", 15)}<b>Staff notice</b><span style="color:#cfe3ff">Playtest night tonight at 8pm.</span></div>
    <main style="padding:24px 32px">${hero(400)}${browse(4)}</main></div>`);
page("2b-rail-play", "2 · Command Rail — rail becomes session column", `
  <aside style="position:absolute;left:0;top:0;bottom:0;width:84px;border-right:1px solid #5b4a26;background:#0b121d;display:flex;flex-direction:column;align-items:center;padding:18px 0;gap:6px">
    <span class="crest" style="margin-bottom:14px"></span>
    ${[["exit", "Exit"], ["cloud", "Saved", "var(--success)"], ["flag", "Report"], ["expand", "Full"], ["trophy", "3/7"], ["bell", "Inbox", "", 4]].map(([ic, l, c, n]) => `<div style="position:relative;width:68px;height:62px;border-radius:5px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:11px;font-weight:600;color:${c || "var(--muted)"};${ic === "exit" ? "background:var(--surface-2);color:var(--text)" : ""}"><span style="position:relative">${i(ic, 21)}${n ? `<span class="dot">${n}</span>` : ""}</span>${l}</div>`).join("")}
    <div style="margin-top:auto"><span class="avatar">EH</span></div></aside>
  <div style="position:absolute;left:84px;right:0;top:0;height:44px;display:flex;align-items:center;gap:14px;padding:0 22px;border-bottom:1px solid var(--border);background:#0b121d"><span class="display" style="font-size:16px">Lantern Dive</span><span class="mono" style="font-size:12px;color:var(--muted)">v1.1.1 · release · scanned Clean</span><span class="pill info" style="margin-left:auto">${i("megaphone", 12)} Staff notice</span></div>
  ${gameCanvas("left:84px;right:0;top:44px;bottom:0")}
  ${phone(`${phoneTop(`<div style="display:flex;gap:14px;align-items:center;color:var(--muted)">${i("search", 22)}<span style="position:relative">${i("bell", 22)}<span class="dot">4</span></span></div>`)}${phoneBody()}${tabbar([["compass", "Discover"], ["library", "Library"], ["folder", "Workshop"], ["chat", "Chat", 1], ["users", "Me"]])}`, "right:64px;top:150px", "Phone · rail becomes tab bar")}`);

// ============ 3. KEEL DOCK ============
const dock = (extra = "") => `<nav style="position:absolute;left:50%;transform:translateX(-50%);bottom:22px;height:72px;display:flex;align-items:center;gap:6px;padding:0 14px;border-radius:10px;border:1px solid #3e5571;background:var(--glass);backdrop-filter:blur(14px);box-shadow:0 18px 60px rgb(0 0 0 / .55), inset 0 1px 0 rgb(255 255 255 / .06)">
  <span class="crest" style="margin:0 12px 0 4px"></span>
  ${[["compass", "Discover"], ["library", "Library", 1], ["folder", "Workshop"], ["chat", "The Pod"]].map(([ic, l, a]) => `<span style="position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;width:92px;font-size:12px;font-weight:600;color:${a ? "var(--text)" : "var(--muted)"}">${i(ic, 22)}${l}${a ? '<span style="position:absolute;bottom:-12px;width:30px;height:2px;background:var(--accent)"></span>' : ""}</span>`).join("")}
  <span style="width:1px;height:40px;background:var(--border);margin:0 10px"></span>${search(240)}<span style="width:8px"></span>${cont()}<span style="width:8px"></span>${bell()}<span style="width:6px"></span>${user()}${extra}</nav>`;
page("3a-dock-browse", "3 · Keel Dock — Library, search open above the dock", `
  <div style="display:flex;align-items:center;gap:12px;height:40px;padding:0 48px;background:var(--info-bg);color:var(--accent);font-size:14px;border-bottom:1px solid var(--border)">${i("megaphone", 16)}<b>Staff notice</b><span style="color:#cfe3ff">Playtest night tonight at 8pm.</span></div>
  <main style="padding:34px 64px">
    <p class="eyebrow">Your shelf</p><h1 class="display" style="font-size:46px;margin:6px 0 24px">Library</h1>
    <h2 class="display" style="font-size:26px;margin-bottom:14px">Recently played</h2>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:18px">${[GAMES[2], GAMES[0], GAMES[1], GAMES[3]].map((g, k) => tile(g, `<p class="mono" style="font-size:11.5px;color:var(--accent);margin-top:6px">${["41m played · 3/7 achievements", "2h 10m · 5/7", "18m · 2/7", "downloaded v0.3"][k]}</p>`)).join("")}</div>
  </main>
  <div style="position:absolute;inset:0;background:rgb(4 8 14 / .5)"></div>
  <div class="card" style="position:absolute;left:50%;transform:translateX(-50%);bottom:110px;width:760px;padding:16px;box-shadow:0 22px 96px rgb(0 0 0 / .65)">
    <div class="search" style="height:48px;border-color:var(--accent);color:var(--text);font-size:16px">${i("search", 18)}<span>lant<span style="border-left:2px solid var(--accent);margin-left:1px"></span></span><span class="kbd">Esc</span></div>
    ${[["Games", [["card-lantern-dive", "Lantern Dive", "Reef Original · plays in browser · v1.1.1"], ["card-last-lantern", "The Last Lantern", "featured art · Elf Harper"]]], ["Members", [[null, "Lantern (Anisia)", "Pod member · 3 games"]]], ["Actions", [[null, "Play Lantern Dive daily dive", "Ctrl Enter"]]]].map(([h, rows]) => `<p class="eyebrow" style="margin:14px 6px 6px">${h}</p>` + rows.map(([a, t, s], k) => `<div style="display:flex;align-items:center;gap:12px;padding:8px 10px;border-radius:4px;${h === "Games" && k === 0 ? "background:var(--surface-3);outline:2px solid var(--accent)" : ""}">${a ? `<span style="width:58px;height:33px;border-radius:3px;background:url(${ART}${a}-640.webp) center/cover"></span>` : `<span class="avatar" style="width:33px;height:33px">${h === "Members" ? "AN" : i("play", 14)}</span>`}<div><p style="font-weight:600">${t}</p><p class="mono" style="font-size:11.5px;color:var(--muted)">${s}</p></div></div>`).join("")).join("")}
  </div>${dock()}`, "", true);
page("3b-dock-play", "3 · Keel Dock — dock becomes the transport row", `
  ${gameCanvas("left:0;right:0;top:0;bottom:60px")}
  <nav style="position:absolute;left:0;right:0;bottom:0;height:60px;display:flex;align-items:center;gap:16px;padding:0 22px;border-top:1px solid #5b4a26;background:#0b121d">
    <span class="btn">${i("exit", 16)} Exit</span><span style="display:flex;align-items:center;gap:10px;padding:5px 14px;border-radius:4px;border:1px solid #5b4a26;background:#1b1608"><span style="color:var(--brass)">${i("trophy", 18)}</span><span><span class="eyebrow" style="font-size:9.5px;color:var(--brass);display:block;line-height:1.1">Achievement · Lantern Dive</span><b style="font-size:14px">Pearl chain · 6 in a row</b></span></span><span style="margin-left:18px">${cloud("Saving…").replace("var(--success)", "var(--warning)")}</span>
    <div style="margin-left:auto;display:flex;gap:10px"><span class="btn">${i("flag", 16)} Report a problem</span><span class="btn">${i("expand", 16)} Fullscreen</span><span class="btn" style="position:relative">${i("bell", 16)}<span class="dot">4</span></span><span class="btn">${i("more", 16)}</span></div></nav>
  ${phone(`<div class="game" style="position:absolute;left:0;right:0;top:0;bottom:76px"><div class="mono" style="position:absolute;left:14px;top:40px;color:#e8f1ff;font-size:13px;text-shadow:0 1px 3px #000">DEPTH 342 m</div></div>
    <div style="position:absolute;left:0;right:0;bottom:0;height:76px;padding:0 10px 14px;display:grid;grid-template-columns:repeat(4,1fr);border-top:1px solid #5b4a26;background:#0b121d">${[["exit", "Exit", "var(--text)"], ["cloud", "Saving…", "var(--warning)"], ["flag", "Report", "var(--accent)"], ["more", "More", "var(--muted)"]].map(([ic, l, c]) => `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:11.5px;font-weight:600;color:${c}">${i(ic, 22)}${l}</div>`).join("")}</div>`, "right:64px;top:120px", "Phone · playing: dock becomes the game bar")}`, "", true);

// ============ 4. WATCH DESK ============
const watchCol = (tab = 0) => `<aside style="position:absolute;right:0;top:0;bottom:0;width:380px;border-left:1px solid var(--border);background:#0b121d;padding:16px 18px;overflow:hidden">
  <div style="display:flex;align-items:center;justify-content:space-between;height:40px">${user()}<span style="color:var(--muted)">${i("x", 18)}</span></div>
  <div style="display:grid;grid-template-columns:1fr 1fr;margin:16px 0 4px;border:1px solid var(--border);border-radius:4px;overflow:hidden">${["Inbox · 4", "This game"].map((l, k) => `<span style="text-align:center;padding:8px;font-weight:600;font-size:13.5px;${k === tab ? "background:var(--surface-3);color:var(--text)" : "color:var(--muted)"}">${l}</span>`).join("")}</div>
  ${tab === 0 ? inboxList() : ""}</aside>`;
page("4a-watch-browse", "4 · Watch Desk — game page with the watch column", `
  <div style="position:absolute;left:0;right:380px;top:0;bottom:0">
    <header style="display:flex;align-items:center;gap:14px;height:56px;padding:0 28px;border-bottom:1px solid var(--border);background:#0b121d"><span class="brand" style="font-size:18px"><span class="crest" style="width:26px;height:26px"></span><span class="silver">The Reef</span></span><span class="btn sm" style="margin-left:16px">${i("grid", 14)} Go to ${i("chev", 12)}</span><span style="font-size:14px;color:var(--muted)">Discover / <b style="color:var(--text)">Lantern Dive</b></span><div style="margin-left:auto;display:flex;gap:12px">${cont()}${search(360)}</div></header>
    <div style="display:flex;align-items:center;gap:12px;height:38px;padding:0 28px;background:#3a2417;color:var(--ember);font-size:13.5px;border-bottom:1px solid #6a3d22">${i("megaphone", 15)}<b>Staff alert</b><span style="color:#ffd9bb">Tonight's Reef Wardens test build changed. Re-download before 8pm.</span></div>
    <main style="padding:24px 28px">${hero(380, "40px 48px")}
      <div style="display:grid;grid-template-columns:1.5fr 1fr;gap:18px;margin-top:20px">
        <div class="card" style="padding:20px"><h3 style="font-size:18px;margin-bottom:10px">Releases</h3>${[["v1.1.1", "Daily boards now reset each day.", "Current release"], ["v1.1.0", "Achievements and Reef Cloud saves.", ""], ["v1.0.0", "First release.", ""]].map(([v, n, c]) => `<div style="display:flex;align-items:center;gap:12px;padding:11px 0;border-top:1px solid var(--border)"><span class="pill">${v}</span><span style="color:var(--muted);font-size:14px;flex:1">${n}</span>${c ? `<span class="pill clean">${c}</span>` : ""}<span class="pill clean">Clean</span></div>`).join("")}</div>
        <div class="card" style="padding:20px"><h3 style="font-size:18px;margin-bottom:10px">Leaderboard · Daily Dec 10</h3>${[["Anisia", "1,204 m"], ["Elf Harper", "988 m"], ["Dev Tester", "612 m"]].map(([n, s], k) => `<div style="display:flex;justify-content:space-between;padding:9px 0;border-top:1px solid var(--border);font-size:14px"><span><span class="mono" style="color:var(--brass);margin-right:10px">${k + 1}</span>${n}</span><span class="mono">${s}</span></div>`).join("")}</div>
      </div></main></div>${watchCol(0)}`);
page("4b-watch-play", "4 · Watch Desk — playing with the report pane open", `
  <div style="position:absolute;left:0;right:420px;top:0;height:48px;display:flex;align-items:center;gap:14px;padding:0 20px;border-bottom:1px solid #5b4a26;background:#0b121d"><span class="btn sm">${i("exit", 15)} Exit</span><span class="display" style="font-size:16px">Reef Wardens</span><span class="pill warn">v1.2.0 · test build</span>${cloud("Test saves")}<div style="margin-left:auto;display:flex;gap:8px"><span class="btn sm" style="background:#3a2417;border-color:#6a3d22;color:var(--ember)">${i("megaphone", 14)} Staff alert</span><span class="btn sm" style="border-color:var(--accent);color:var(--accent)">${i("flag", 14)} Report</span><span class="btn sm" style="position:relative">${i("bell", 14)} Inbox<span class="dot">4</span></span><span class="btn sm">${i("expand", 14)}</span></div></div>
  <div class="game" style="position:absolute;left:0;right:420px;top:48px;bottom:0;background-image:url(${ART}card-reef-wardens-1920.webp)"><div class="mono" style="position:absolute;left:24px;top:20px;color:#e8f1ff;font-size:15px;text-shadow:0 1px 3px #000">WAVE 9 · WRECK YARD · HEART 62%</div></div>
  <aside style="position:absolute;right:0;top:0;bottom:0;width:420px;border-left:1px solid var(--border);background:#0b121d;padding:20px">
    <p class="eyebrow" style="color:var(--accent)">Playtest call · Reef Wardens v1.2.0</p><p style="font-size:17px;margin:8px 0 18px">Is wave 9 on Wreck Yard too hard now?</p>
    <h3 class="display" style="font-size:22px;margin-bottom:12px">Report a problem</h3>
    <div style="display:flex;gap:8px;margin-bottom:14px">${["Something broke", "Idea", "Other"].map((l, k) => `<span class="btn sm" style="${k === 0 ? "border-color:var(--accent);color:var(--accent)" : ""}">${l}</span>`).join("")}</div>
    <p class="eyebrow" style="margin-bottom:6px">What happened?</p><div style="height:110px;border:1px solid var(--border-control,#7188a1);border-radius:4px;padding:10px;font-size:14px;color:#dfe8f6;background:var(--bg)">Wave 9 spawns three Maws at once; I lost the Heart in 20s even with full bloom.</div>
    <p class="eyebrow" style="margin:14px 0 6px">Sent with your report (from the game)</p>
    <div class="mono" style="font-size:12px;border:1px solid var(--border);border-radius:4px;padding:10px;line-height:1.8;color:var(--muted)">wave 9 · map wreck-yard · heart 62 · coral 14<br><span style="color:var(--success)">☑ include these details</span></div>
    <div style="display:flex;gap:10px;margin-top:16px"><span class="btn primary">Send to the team</span><span class="btn">${i("play", 14)} Return to game</span></div>
    <p style="font-size:12.5px;color:var(--muted);margin-top:14px">The game keeps running while you write. Esc returns focus to the game.</p></aside>
  ${phone(`${phoneTop(`<div style="display:flex;gap:14px;align-items:center;color:var(--muted)">${i("grid", 22)}${i("search", 22)}<span class="avatar" style="width:30px;height:30px;font-size:11px">EH</span></div>`)}${phoneBody(60, 64)}<div style="position:absolute;left:0;right:0;bottom:0;height:64px;display:flex;align-items:center;gap:10px;padding:0 16px 8px;border-top:1px solid var(--border);background:#0b121d"><span style="position:relative;color:var(--accent)">${i("bell", 22)}<span class="dot">4</span></span><b style="font-size:14px">Inbox</b><span style="font-size:13px;color:var(--ember)">1 fix to confirm</span><span style="margin-left:auto;color:var(--muted)">${i("chev", 18)}</span></div>`, "right:500px;top:150px", "Phone · watch column = one bar")}`);

// ============ 5. CHART INDEX ============
const locbar = (where) => `<header style="position:absolute;left:0;right:0;top:0;height:52px;display:flex;align-items:center;gap:14px;padding:0 24px;background:linear-gradient(180deg,rgb(6 10 18 / .85),rgb(6 10 18 / .0));z-index:3"><span class="btn" style="background:rgb(9 14 23 / .7);border-color:#5b4a26">${i("map", 17)} Index</span><span style="color:#dfe8f6;font-size:14px">${where}</span><div style="margin-left:auto;display:flex;gap:10px;align-items:center">${search(300).replace('background: rgb(9 14 23 / .6)', '')}${bell()}<span class="avatar">EH</span></div></header>`;
const chartLines = `<svg style="position:absolute;inset:0;width:100%;height:100%;opacity:.16" viewBox="0 0 1920 1080" preserveAspectRatio="none"><defs><pattern id="g" width="96" height="96" patternUnits="userSpaceOnUse"><path d="M96 0H0V96" fill="none" stroke="#c9a45c" stroke-width="1"/></pattern></defs><rect width="1920" height="1080" fill="url(#g)"/><circle cx="1500" cy="300" r="220" fill="none" stroke="#c9a45c"/><circle cx="1500" cy="300" r="160" fill="none" stroke="#c9a45c" stroke-dasharray="4 8"/><path d="M1500 40v520M1240 300h520" stroke="#c9a45c"/></svg>`;
const col = (h, items) => `<div style="padding:0 34px;border-left:1px solid #5b4a26"><p class="eyebrow" style="color:var(--brass);font-size:12px">${h}</p>${items.map(([ic, l, s, n]) => `<div style="display:flex;align-items:center;gap:14px;padding:14px 0;border-bottom:1px solid rgb(51 71 94 / .6)"><span style="color:var(--accent)">${i(ic, 24)}</span><div style="flex:1"><p class="display" style="font-size:24px">${l}</p><p style="font-size:13px;color:var(--muted)">${s}</p></div>${n ? `<span class="dot" style="position:static">${n}</span>` : ""}</div>`).join("")}</div>`;
page("5a-index-open", "5 · Chart Index — the Index open", `
  <div class="art" style="position:absolute;inset:0;background-image:url(${ART}card-lantern-dive-1920.webp);filter:blur(6px) brightness(.35);transform:scale(1.04)"></div>
  <div style="position:absolute;inset:0;background:rgb(7 13 22 / .86)"></div>${chartLines}
  <header style="position:relative;display:flex;align-items:center;gap:16px;height:84px;padding:0 48px;border-bottom:1px solid #5b4a26"><span class="brand"><span class="crest"></span><span class="silver">The Reef</span></span><span class="btn" style="margin-left:24px">${i("x", 16)} Close index</span><span style="color:var(--muted);font-size:14px">Return to <b style="color:var(--text)">Library</b></span><div style="margin-left:auto;display:flex;gap:14px;align-items:center">${search(460)}${user()}</div></header>
  <div style="position:relative;display:flex;align-items:center;gap:12px;height:44px;padding:0 48px;color:var(--accent);font-size:14px">${i("megaphone", 16)}<b>Staff notice</b><span style="color:#cfe3ff">Playtest night tonight at 8pm.</span></div>
  <div style="position:relative;display:grid;grid-template-columns:1fr 1fr 1fr 1.25fr;padding:40px 14px 0">
    ${col("Play", [["compass", "Discover", "Every game in The Pod"], ["library", "Library", "Your shelf · 4 recently played"], ["play", "Continue", "Lantern Dive · 2h ago"]])}
    ${col("Workshop", [["folder", "Projects", "2 teams"], ["upload", "Publish", "Upload a build"], ["key", "Access keys", "Hand out or redeem"]])}
    ${col("The Pod", [["chat", "Chat", "1 mention", 1], ["users", "Members", "Find someone"], ["shield", "Staff desk", "2 releases waiting", 2]])}
    <div style="padding:0 34px;border-left:1px solid #5b4a26"><p class="eyebrow" style="color:var(--brass);font-size:12px">Inbox · 4</p>${inboxList(true)}</div>
  </div>
  <div style="position:relative;margin:34px 48px 0;padding-top:22px;border-top:1px solid #5b4a26"><p class="eyebrow" style="color:var(--brass);font-size:12px;margin-bottom:14px">Jump back in</p><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:18px">${[["card-lantern-dive","Lantern Dive","played 2h ago · 41m"],["card-reef-wardens","Reef Wardens","test build · playtest call"],["card-tidepool-merge","Tidepool Merge","yesterday · 18m"],["default-game-cover","Shard Works","your project · 3 open reports"]].map(([a,t,s])=>`<div style="display:flex;gap:14px;align-items:center;padding:10px;border:1px solid var(--border);border-radius:5px;background:rgb(16 25 37 / .7)"><span style="width:120px;height:68px;border-radius:3px;background:url(${ART}${a}-640.webp) center/cover;flex:none"></span><div><p class="display" style="font-size:19px">${t}</p><p class="mono" style="font-size:11.5px;color:var(--muted)">${s}</p></div></div>`).join("")}</div></div>
  <p class="mono" style="position:absolute;left:0;right:0;bottom:30px;text-align:center;color:var(--muted);font-size:12px">Arrows move between groups · Enter opens · Esc returns to Library</p>`);
page("5b-index-play", "5 · Chart Index — at rest: art-forward, one strip while playing", `
  ${gameCanvas("inset:0")}
  <div style="position:absolute;left:50%;bottom:22px;transform:translateX(-50%);display:flex;align-items:center;gap:12px;height:56px;padding:0 12px;border-radius:8px;background:var(--glass);border:1px solid #5b4a26;backdrop-filter:blur(12px)">
    <span class="btn">${i("exit", 16)} Exit</span>${cloud()}<span style="width:1px;height:28px;background:var(--border)"></span><span class="btn">${i("flag", 16)} Report</span><span class="btn">${i("expand", 16)}</span><span class="btn" style="position:relative;border-color:#5b4a26">${i("map", 16)} Index<span class="dot">4</span></span></div>
  ${phone(`<div style="position:absolute;inset:0;background:url(${ART}card-tidepool-merge-1280.webp) center/cover"></div><div class="scrim" style="position:absolute;inset:0"></div>
    <div style="position:absolute;left:0;right:0;top:0;height:60px;display:flex;align-items:center;gap:12px;padding:0 14px;background:linear-gradient(180deg,rgb(6 10 18 / .9),transparent)"><span class="btn sm" style="background:rgb(9 14 23 / .7);border-color:#5b4a26">${i("map", 15)} Index</span><span style="font-size:13px">Tidepool Merge</span><span style="margin-left:auto;display:flex;gap:12px">${i("search", 21)}<span style="position:relative">${i("bell", 21)}<span class="dot">4</span></span></span></div>
    <div style="position:absolute;left:18px;right:18px;bottom:40px"><p class="eyebrow" style="color:var(--accent)">Puzzle · Clean</p><h3 class="display silver" style="font-size:40px;margin:6px 0">Tidepool Merge</h3><p style="color:#dfe8f6">Slide, merge and outlast the tide.</p><span class="btn primary" style="margin-top:14px;width:100%;justify-content:center">${i("play")} Play in browser</span></div>`, "right:64px;top:150px", "Phone · location bar, art first")}`);
console.log("ok");
