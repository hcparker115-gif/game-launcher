"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { ReportForm } from "@/components/report-form";
import { useHud } from "@/components/shell";
import { readPrefs } from "@/components/launch-prefs";
import { saveGameNote } from "@/app/addon-actions";
import type { Support } from "@/lib/addons";

const MAX_KEYS = 64;
const MAX_VALUE = 64 * 1024;
const BEAT_MS = 30_000;

type Popup = { id: number; kind: "achievement" | "score" | "info"; title: string; body: string };

/** Changes this browser made that the server hasn't confirmed yet (per member, game and channel). */
function readPending(slot: string): Record<string, string> {
  try {
    const v = JSON.parse(localStorage.getItem(slot) ?? "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}
function writePending(slot: string, v: Record<string, string>) {
  try {
    if (Object.keys(v).length) localStorage.setItem(slot, JSON.stringify(v));
    else localStorage.removeItem(slot);
  } catch { /* storage blocked: the in-memory queue still retries */ }
}

/**
 * Runs a build in a sandboxed frame and does the platform work around it:
 *  - Reef Cloud: the game gets its saves through the URL hash and posts changes back;
 *    they're synced to the member's account (and cached in this browser).
 *  - Playtime: a heartbeat every 30s while the tab is visible.
 *  - Achievements and leaderboard scores the game reports, with a popup.
 */
export function GamePlayer({ src, slug, title, buildId, version, cloud, userId, channel, gameId, note, supports, whatsNew }: {
  src: string; slug: string; title: string; buildId: string; version: string; cloud: Record<string, string>;
  userId: string;
  /** "release" or "test": a test build keeps its own saves. */
  channel: "release" | "test";
  gameId: string;
  /** The member's private note for this game. */
  note: { body: string; at: string } | null;
  /** Launch options this build reads from reef-prefs. */
  supports: Support[];
  /** Patch notes shown once to members who played an earlier version. */
  whatsNew: { id: string; title: string; body: string } | null;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const saves = useRef<Record<string, string>>({ ...cloud });
  const dirty = useRef<Record<string, string>>({});
  const flushT = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Scoped to the member: another account in this browser never sees these.
  const slot = `reef-pending:${userId}:${slug}:${channel}`;
  const [url, setUrl] = useState<string | null>(null);
  const [run, setRun] = useState(0);
  const [popups, setPopups] = useState<Popup[]>([]);
  const [cloudState, setCloudState] = useState<"synced" | "saving" | "offline">("synced");
  const [report, setReport] = useState<{ open: boolean; context: Record<string, string | number> | null; n: number }>({ open: false, context: null, n: 0 });

  const api = (body: object, keepalive = false) =>
    fetch(`/api/play/${buildId}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), keepalive });

  function popup(p: Omit<Popup, "id">) {
    const id = Date.now() + Math.random();
    setPopups((l) => [...l.slice(-2), { ...p, id }]);
    setTimeout(() => setPopups((l) => l.filter((x) => x.id !== id)), 5500);
  }

  function flush(keepalive = false) {
    if (flushT.current) { clearTimeout(flushT.current); flushT.current = null; }
    const entries = dirty.current;
    if (!Object.keys(entries).length) return;
    dirty.current = {};
    setCloudState("saving");
    const settle = (ok: boolean) => {
      if (ok) {
        // Drop confirmed keys from the pending cache, unless they changed again meanwhile.
        const pending = readPending(slot);
        for (const [k, v] of Object.entries(entries)) if (pending[k] === v) delete pending[k];
        writePending(slot, pending);
        setCloudState("synced");
      } else {
        // Keep them: still in this browser, and retried on the next save or visit.
        dirty.current = { ...entries, ...dirty.current };
        setCloudState("offline");
      }
    };
    api({ op: "save", entries }, keepalive).then((r) => settle(r.ok)).catch(() => settle(false));
  }

  function queueSave(key: string, value: string) {
    saves.current[key] = value;
    dirty.current[key] = value;
    writePending(slot, { ...readPending(slot), [key]: value });
    if (!flushT.current) flushT.current = setTimeout(() => flush(), 1500);
  }

  // First load: changes this member made here that never reached the server win over
  // the (older) cloud copy, and get sent again.
  useEffect(() => {
    try { localStorage.removeItem(`reef-play:${slug}`); } catch { /* old shared cache, no longer used */ }
    for (const [k, v] of Object.entries(readPending(slot))) if (typeof v === "string") queueSave(k, v);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Launch options the member switched on (only ones this build says it reads).
    const saved = readPrefs(userId, slug);
    const prefs = Object.fromEntries(supports.filter((k) => saved[k]).map((k) => [k, true]));
    const extra = Object.keys(prefs).length ? `&reef-prefs=${encodeURIComponent(JSON.stringify(prefs))}` : "";
    setUrl(`${src}#reef-save=${encodeURIComponent(JSON.stringify(saves.current))}${extra}`);
    // Only a new build or a restart reloads the game; prefs are read at that moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, run]);

  useEffect(() => {
    function onMessage(e: MessageEvent) {
      if (e.source !== frame.current?.contentWindow) return;
      const d = e.data as Record<string, unknown> | null;
      if (!d || typeof d !== "object") return;
      if (d.type === "reef-save" && typeof d.key === "string" && typeof d.value === "string") {
        if (d.key.length > 120 || d.value.length > MAX_VALUE) return;
        if (!(d.key in saves.current) && Object.keys(saves.current).length >= MAX_KEYS) return;
        queueSave(d.key, d.value);
        return;
      }
      if (d.reef !== 1) return;
      if (d.type === "achievement" && typeof d.id === "string") {
        api({ op: "achieve", key: d.id })
          .then((r) => (r.ok ? r.json() : null))
          .then((j) => { if (j?.new) popup({ kind: "achievement", title: j.name, body: j.description }); })
          .catch(() => {});
      } else if (d.type === "feedback") {
        // The game's own "Send feedback" button: open the report form with its details.
        const ctx = d.context && typeof d.context === "object" ? Object.fromEntries(Object.entries(d.context as Record<string, unknown>).filter(([, v]) => typeof v === "string" || typeof v === "number").slice(0, 20)) as Record<string, string | number> : null;
        setReport((r) => ({ open: true, context: ctx, n: r.n + 1 }));
      } else if (d.type === "score" && typeof d.mode === "string" && typeof d.value === "number") {
        api({ op: "score", mode: d.mode, value: Math.floor(d.value), label: typeof d.label === "string" ? d.label.slice(0, 80) : "" })
          .then((r) => (r.ok ? r.json() : null))
          .then((j) => { if (j?.best) popup({ kind: "score", title: "New personal best", body: typeof d.label === "string" ? d.label : String(d.value) }); })
          .catch(() => {});
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buildId]);

  // Playtime heartbeat (only while the tab is visible) and a last save flush on the way out.
  useEffect(() => {
    const session = crypto.randomUUID();
    const beat = () => { if (document.visibilityState === "visible") api({ op: "beat", session }).catch(() => {}); };
    beat();
    const t = setInterval(beat, BEAT_MS);
    const onHide = () => { if (document.visibilityState === "hidden") flush(true); };
    document.addEventListener("visibilitychange", onHide);
    const onLeave = () => flush(true);
    window.addEventListener("pagehide", onLeave);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", onHide); window.removeEventListener("pagehide", onLeave); flush(true); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buildId, run]);

  const hud = useHud();
  const [menu, setMenu] = useState<null | "more" | "notice">(null);
  const fullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : wrap.current?.requestFullscreen?.())?.catch(() => {});
  // The Inbox and search live outside the fullscreen element, so leave fullscreen first.
  const openHud = (p: "inbox" | "search") => { setMenu(null); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); hud.open(p); };
  const [notesOpen, setNotesOpen] = useState(false);
  const [prefill, setPrefill] = useState<string | undefined>(undefined);
  const toggleReport = () => { setNotesOpen(false); setPrefill(undefined); setReport((r) => ({ open: !r.open, context: r.open ? null : r.context, n: r.n + 1 })); };
  const toggleNotes = () => { setReport((r) => ({ ...r, open: false })); setNotesOpen((o) => !o); };
  const noteToReport = (text: string) => { setNotesOpen(false); setPrefill(text.slice(0, 4000)); setReport((r) => ({ open: true, context: null, n: r.n + 1 })); };
  const [news, setNews] = useState<typeof whatsNew>(null);
  useEffect(() => {
    if (!whatsNew) return;
    // Seen-before flag lives in browser storage, readable only after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    try { if (!localStorage.getItem(`reef-whatsnew:${userId}:${whatsNew.id}`)) setNews(whatsNew); } catch { setNews(whatsNew); }
  }, [whatsNew, userId]);
  const dismissNews = () => { if (news) { try { localStorage.setItem(`reef-whatsnew:${userId}:${news.id}`, "1"); } catch { /* fine */ } } setNews(null); };
  const cloudText = channel === "test" ? (cloudState === "offline" ? "Test saves · couldn't sync" : cloudState === "saving" ? "Test saves · saving…" : "Test saves")
    : cloudState === "synced" ? "Saved" : cloudState === "saving" ? "Saving…" : "Couldn't sync";
  const cloudTone = cloudState === "offline" ? "text-danger" : cloudState === "saving" ? "text-warning" : "text-success";

  return (
    <div ref={wrap} className="flex h-dvh flex-col bg-black">
      {/* Session strip: everything a player or tester needs, inside the fullscreen element. */}
      <header className="relative flex h-12 shrink-0 items-center gap-2 border-b border-[#5b4a26] bg-[#0b121d] px-2 sm:gap-3 sm:px-4">
        <Link href={`/games/${slug}`} className="btn btn-sm" onClick={() => flush(true)}><Icon name="back" size={15} /> Exit</Link>
        <span className="display hidden truncate text-base sm:block">{title}</span>
        <span className={`mono hidden text-xs md:inline ${channel === "test" ? "text-warning" : "text-muted"}`}>v{version}{channel === "test" ? " · test build" : ""}</span>
        <span className={`flex min-w-0 items-center gap-1.5 text-xs sm:ml-3 sm:text-sm ${cloudTone}`} title={cloudState === "offline" ? "Kept in this browser and retried on your next save or visit." : "Reef Cloud keeps your saves on your account, on any device."} aria-live="polite">
          <Icon name="cloud" size={16} className="shrink-0" /><span className="truncate"><span className="hidden lg:inline">Reef Cloud · </span>{cloudText}</span>
        </span>
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          {hud.announcement ? (
            <button type="button" className={`btn btn-sm hidden sm:inline-flex ${hud.announcement.tone === "alert" ? "border-[color-mix(in_srgb,var(--danger)_45%,transparent)] text-danger" : "text-info"}`} aria-expanded={menu === "notice"} onClick={() => setMenu(menu === "notice" ? null : "notice")}>
              <Icon name="megaphone" size={14} /> {hud.announcement.tone === "alert" ? "Staff alert" : "Staff notice"}
            </button>
          ) : null}
          <button type="button" className={`btn btn-sm ${notesOpen ? "border-accent text-accent" : ""}`} aria-expanded={notesOpen} onClick={toggleNotes}>
            <Icon name="note" size={14} /> <span className="hidden md:inline">Notes</span>
          </button>
          <button type="button" className={`btn btn-sm ${report.open ? "border-accent text-accent" : ""}`} aria-expanded={report.open} onClick={toggleReport}>
            <Icon name="flag" size={14} /> <span className="hidden sm:inline">Report a problem</span><span className="sm:hidden">Report</span>
          </button>
          <button type="button" className="btn btn-sm hidden sm:inline-flex" onClick={fullscreen}><Icon name="expand" size={14} /> <span className="hidden lg:inline">Fullscreen</span></button>
          <button type="button" className="btn btn-sm px-2" aria-label="More session controls" aria-expanded={menu === "more"} onClick={() => setMenu(menu === "more" ? null : "more")}><Icon name="more" size={16} /></button>
          <button type="button" className="btn btn-sm relative px-2" aria-label={`Inbox, ${hud.inboxCount} need you`} onClick={() => openHud("inbox")}>
            <Icon name="bell" size={15} />
            {hud.inboxCount ? <span className="mono absolute -right-1.5 -top-1.5 grid min-w-[18px] place-items-center rounded-full bg-ember px-1 text-[11px] font-bold leading-[18px] text-[#140c02]">{hud.inboxCount}</span> : null}
          </button>
        </div>
        {menu === "more" ? (
          <div className="hud-pop right-2 top-12 w-64">
            <button type="button" className="hud-pop-item w-full" onClick={() => { setMenu(null); flush(); setRun((r) => r + 1); }}><Icon name="restart" size={16} /> Restart game</button>
            <button type="button" className="hud-pop-item w-full sm:hidden" onClick={() => { setMenu(null); fullscreen(); }}><Icon name="expand" size={16} /> Fullscreen</button>
            {hud.announcement ? <button type="button" className="hud-pop-item w-full sm:hidden" onClick={() => setMenu("notice")}><Icon name="megaphone" size={16} /> Staff notice</button> : null}
            <button type="button" className="hud-pop-item w-full" onClick={() => openHud("search")}><Icon name="search" size={16} /> Search Reef</button>
            <p className="px-3 py-2 text-xs text-muted">Runs sandboxed: the game can&apos;t see your account or reach other sites.</p>
          </div>
        ) : null}
        {menu === "notice" && hud.announcement ? (
          <div role="status" className="hud-pop right-2 top-12 w-[min(420px,calc(100vw-16px))] p-4 text-sm">
            <p className="eyebrow mb-1">{hud.announcement.tone === "alert" ? "Staff alert" : "Staff notice"}</p>
            <p>{hud.announcement.text}</p>
            <button type="button" className="btn btn-sm mt-3" onClick={() => setMenu(null)}>Close</button>
          </div>
        ) : null}
      </header>

      <div className="relative flex min-h-0 flex-1">
        <div className="relative min-w-0 flex-1" onPointerDown={() => setMenu(null)}>
          {url ? (
            <iframe
              key={run}
              ref={frame}
              src={url}
              title={title}
              className="absolute inset-0 h-full w-full border-0"
              sandbox="allow-scripts allow-pointer-lock allow-orientation-lock"
              allow="autoplay; gamepad; fullscreen"
              referrerPolicy="origin"
            />
          ) : null}
          {news ? (
            <div role="dialog" aria-labelledby="whats-new" className="card absolute left-4 top-4 z-[5] w-[min(400px,calc(100%-32px))] border-accent bg-[rgb(16_25_37/.96)] p-4 shadow-lg">
              <p className="eyebrow text-accent">What&apos;s new in v{version}</p>
              <h2 id="whats-new" className="mt-1 text-lg font-semibold">{news.title}</h2>
              <p className="mt-1 line-clamp-6 whitespace-pre-line text-sm text-muted">{news.body}</p>
              <div className="mt-3 flex gap-2">
                <button type="button" className="btn btn-sm btn-primary" onClick={dismissNews}><Icon name="play" size={13} /> Play</button>
                <Link href={`/games/${slug}#news`} className="btn btn-sm" onClick={() => { dismissNews(); flush(true); }}>Read it all</Link>
              </div>
            </div>
          ) : null}
          <div className="pointer-events-none absolute bottom-4 right-4 flex w-[min(340px,calc(100%-32px))] flex-col gap-2" aria-live="polite">
            {popups.map((p) => (
              <div key={p.id} className="card flex items-start gap-3 border-l-4 border-l-[var(--ember)] bg-[rgb(9_14_23/.94)] px-4 py-3 text-[var(--on-art)] shadow-lg">
                <Icon name={p.kind === "achievement" ? "star" : "spark"} size={22} className="mt-0.5 shrink-0 text-[var(--ember)]" />
                <div className="min-w-0">
                  <p className="mono text-[11px] uppercase tracking-[.14em] text-[var(--ember)]">{p.kind === "achievement" ? "Achievement unlocked" : "Leaderboard"}</p>
                  <p className="font-semibold">{p.title}</p>
                  {p.body ? <p className="text-sm opacity-80">{p.body}</p> : null}
                </div>
              </div>
            ))}
          </div>
        </div>
        {/* The report pane sits beside the game (over it on phones); the frame stays mounted and running. */}
        {report.open ? (
          <aside aria-label="Report a problem" className="absolute inset-0 z-10 overflow-y-auto border-l border-line bg-surface-1 p-5 sm:static sm:w-[420px] sm:shrink-0">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="display text-xl">Report a problem</h2>
              <button type="button" className="btn btn-sm" onClick={toggleReport}><Icon name="play" size={13} /> Return to game</button>
            </div>
            <ReportForm key={report.n} buildId={buildId} version={version} context={report.context} happened={prefill} />
            <p className="mt-4 text-xs text-muted">The game keeps running while you write.</p>
          </aside>
        ) : null}
        {notesOpen ? <NotesPane gameId={gameId} title={title} initial={note} slot={`reef-note:${userId}:${slug}`} onClose={toggleNotes} onReport={noteToReport} /> : null}
      </div>
    </div>
  );
}

/** Private notes beside the game. Saves as you type (and keeps a copy in this browser until the server has it). */
function NotesPane({ gameId, title, initial, slot, onClose, onReport }: {
  gameId: string; title: string; initial: { body: string; at: string } | null; slot: string;
  onClose: () => void; onReport: (text: string) => void;
}) {
  const [body, setBody] = useState(() => { try { return localStorage.getItem(slot) ?? initial?.body ?? ""; } catch { return initial?.body ?? ""; } });
  const [state, setState] = useState<{ s: "saved" | "saving" | "error"; at?: string; msg?: string }>({ s: "saved", at: initial?.at });
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const save = (text: string) => {
    setState({ s: "saving" });
    saveGameNote(gameId, text)
      .then((r) => { if (r.ok) { try { localStorage.removeItem(slot); } catch { /* fine */ } setState({ s: "saved", at: r.at }); } else setState({ s: "error", msg: r.error }); })
      .catch(() => setState({ s: "error", msg: "Couldn't reach the Reef. Kept in this browser." }));
  };
  useEffect(() => {
    // A copy left from a failed save gets sent again.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (body !== (initial?.body ?? "")) save(body);
    area.current?.focus();
    return () => { if (t.current) clearTimeout(t.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const change = (v: string) => {
    setBody(v);
    try { localStorage.setItem(slot, v); } catch { /* fine */ }
    if (t.current) clearTimeout(t.current);
    t.current = setTimeout(() => save(v), 900);
  };
  const looksLikeBug = /\b(bug|broke|broken|crash|crashed|froze|frozen|stuck|glitch|doesn'?t work)\b/i.test(body);
  const toReport = () => {
    const a = area.current;
    const sel = a && a.selectionEnd > a.selectionStart ? body.slice(a.selectionStart, a.selectionEnd) : body;
    onReport(sel.trim());
  };
  return (
    <aside aria-label="Notes" className="absolute inset-0 z-10 flex flex-col overflow-y-auto border-l border-line bg-surface-1 p-5 sm:static sm:w-[420px] sm:shrink-0">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="display truncate text-xl">Notes · {title}</h2>
        <button type="button" className="btn btn-sm shrink-0" onClick={onClose}><Icon name="play" size={13} /> Return to game</button>
      </div>
      <p className="mb-2 text-xs text-muted">Private to you. Run plans, puzzle clues, things to tell the team.</p>
      <label htmlFor="reef-note" className="sr-only">Your notes</label>
      <textarea id="reef-note" ref={area} value={body} onChange={(e) => change(e.target.value)} maxLength={8000} className="input min-h-[260px] flex-1 resize-none leading-relaxed" placeholder={"Pearls respawn after the 3rd spar.\nTry the Tackle Shop lantern next."} />
      <p className={`mono mt-2 text-xs ${state.s === "error" ? "text-danger" : "text-muted"}`} aria-live="polite">
        {state.s === "saving" ? "Saving…" : state.s === "error" ? state.msg : state.at ? `Saved to your account · ${new Date(state.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Saved to your account as you type"}
      </p>
      {body.trim().length >= 10 ? (
        <div className={`mt-4 rounded-[5px] border p-3 text-sm ${looksLikeBug ? "border-[color-mix(in_srgb,var(--warning)_45%,transparent)] bg-warning-bg" : "border-line"}`}>
          {looksLikeBug ? <p className="mb-2 font-semibold text-warning">This note mentions a bug</p> : null}
          <button type="button" className="btn btn-sm" onClick={toReport}><Icon name="flag" size={13} /> Turn into a report</button>
          <p className="mt-2 text-xs text-muted">Uses the text you selected, or the whole note.</p>
        </div>
      ) : null}
    </aside>
  );
}
