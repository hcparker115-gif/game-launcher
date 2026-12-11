"use client";
// "Soundings" HUD (design/next-phase/hud): one masthead with the destinations, search,
// Inbox and account; a bottom tab bar on phones; no chrome at all on the play page
// (the player draws its own session strip).
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { PauseArtToggle } from "@/components/art";
import { Icon, type IconName } from "@/components/icons";
import { Avatar, Brand, CoverArt } from "@/components/ui";
import { signOutAction } from "@/app/actions";
import { confirmReport } from "@/app/team-actions";
import type { Announcement, ContinueGame, Inbox, InboxItem } from "@/lib/hud";

export type { Announcement };

/** Lets the play page's session strip open the Inbox and search, and show the notice. */
type Hud = { inboxCount: number; announcement: Announcement; open: (p: "inbox" | "search") => void };
const HudContext = createContext<Hud>({ inboxCount: 0, announcement: null, open: () => {} });
export const useHud = () => useContext(HudContext);

type NavItem = { href: string; label: string; icon: IconName; exact?: boolean; count?: number };
const WORKSHOP: NavItem[] = [
  { href: "/projects", label: "Projects", icon: "folder" },
  { href: "/upload", label: "Publish", icon: "upload" },
  { href: "/keys", label: "Access keys", icon: "key" },
  { href: "/redeem", label: "Redeem a key", icon: "plus" },
];
const STAFF: NavItem[] = [
  { href: "/admin", label: "Review desk", icon: "shield", exact: true },
  { href: "/admin/games", label: "Games", icon: "star" },
  { href: "/admin/members", label: "Members", icon: "users" },
  { href: "/admin/log", label: "Site log", icon: "clock" },
];

const isActive = (path: string, it: { href: string; exact?: boolean }) => path === it.href || (!it.exact && path.startsWith(it.href + "/"));
const section = (path: string) =>
  path.startsWith("/store") || path.startsWith("/games") ? "discover"
  : path.startsWith("/library") ? "library"
  : WORKSHOP.some((w) => isActive(path, w)) ? "workshop"
  : path.startsWith("/admin") ? "staff" : "";

/** Closes on outside click, Escape and navigation. */
function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); (ref.current?.querySelector("button") as HTMLButtonElement | null)?.focus(); } };
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", down); document.removeEventListener("keydown", key); };
  }, [open]);
  return { open, setOpen, ref };
}

function Count({ n, tone = "ember" }: { n: number; tone?: "ember" | "warning" | "accent" }) {
  if (!n) return null;
  const bg = tone === "warning" ? "bg-warning" : tone === "accent" ? "bg-accent" : "bg-ember";
  return <span className={`mono inline-grid min-w-[18px] place-items-center rounded-full px-1 text-[11px] font-bold leading-[18px] text-[#140c02] ${bg}`}>{n}</span>;
}

function NavMenu({ label, items, active, count }: { label: string; items: NavItem[]; active: boolean; count?: number }) {
  const { open, setOpen, ref } = usePopover();
  const path = usePathname();
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen(!open)} className={`hud-tab ${active ? "is-active" : ""}`}>
        {label} <Icon name="chev" size={13} /> {count ? <Count n={count} tone="warning" /> : null}
      </button>
      {open ? (
        <ul className="hud-pop left-0 w-60">
          {items.map((it) => (
            <li key={it.href}>
              <Link href={it.href} aria-current={isActive(path, it) ? "page" : undefined} className="hud-pop-item">
                <Icon name={it.icon} size={17} /> <span className="flex-1">{it.label}</span> {it.count ? <Count n={it.count} tone="warning" /> : null}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function AccountMenu({ user, staffLabel, compact = false }: { user: { id: string; name: string | null; image: string | null }; staffLabel: string | null; compact?: boolean }) {
  const { open, setOpen, ref } = usePopover();
  const role = staffLabel ? `Reef ${staffLabel.toLowerCase()}` : "Pod member";
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-expanded={open} aria-haspopup="true" aria-label={`${user.name ?? "Account"}, ${role}`} onClick={() => setOpen(!open)} className="flex min-h-11 items-center gap-2.5 rounded-[var(--radius-control)] px-1.5 hover:bg-surface-2">
        <Avatar name={user.name} image={user.image} size={compact ? 32 : 34} />
        {!compact ? (
          <span className="hidden text-left leading-tight min-[1280px]:block">
            <span className="block max-w-[130px] truncate text-sm font-semibold">{user.name}</span>
            <span className={`mono block text-[11px] ${staffLabel ? "text-ember" : "text-muted"}`}>{role}</span>
          </span>
        ) : null}
      </button>
      {open ? (
        <div className="hud-pop right-0 w-64 p-2">
          <p className="px-3 pb-2 pt-1 text-sm"><strong className="block">{user.name}</strong><span className={`mono text-xs ${staffLabel ? "text-ember" : "text-muted"}`}>{role}</span></p>
          <Link href={`/members/${user.id}`} className="hud-pop-item"><Icon name="user" size={17} /> Your profile</Link>
          <div className="px-1.5 py-1"><PauseArtToggle /></div>
          <form action={signOutAction}><button className="hud-pop-item w-full"><Icon name="x" size={17} /> Sign out</button></form>
        </div>
      ) : null}
    </div>
  );
}

const KIND_ICON: Record<InboxItem["kind"], IconName> = { fix: "flag", playtest: "play", reports: "message", staff: "shield", update: "check" };
const KIND_TONE: Record<InboxItem["kind"], string> = { fix: "text-ember", playtest: "text-accent", reports: "text-warning", staff: "text-warning", update: "text-success" };

function InboxRow({ it, onGo }: { it: InboxItem; onGo: () => void }) {
  return (
    <li className="flex gap-3 rounded-[var(--radius-card)] border border-line bg-surface-2 p-3">
      <Icon name={KIND_ICON[it.kind]} size={18} className={`mt-0.5 shrink-0 ${KIND_TONE[it.kind]}`} />
      <div className="min-w-0 flex-1">
        <Link href={it.href} onClick={onGo} className="font-semibold hover:text-accent">{it.title}</Link>
        <p className="mono text-xs text-muted">{it.sub}</p>
        {it.body ? <p className="mt-1 line-clamp-2 text-sm text-muted">{it.body}</p> : null}
        {it.kind === "fix" && it.reportId ? (
          <div className="mt-2 flex flex-wrap gap-2">
            <form action={confirmReport.bind(null, it.reportId, true)}><button className="btn btn-sm btn-primary"><Icon name="check" size={13} /> Fixed</button></form>
            <form action={confirmReport.bind(null, it.reportId, false)}><button className="btn btn-sm">Still broken</button></form>
          </div>
        ) : it.cta ? (
          <Link href={it.href} onClick={onGo} className="btn btn-sm mt-2">{it.cta}</Link>
        ) : null}
      </div>
    </li>
  );
}

function InboxDrawer({ inbox, onClose }: { inbox: Inbox; onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    panel.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [onClose]);
  const groups: [string, InboxItem[]][] = [["Needs your action", inbox.action], ["Staff", inbox.staff], ["Updates", inbox.updates]];
  const empty = !inbox.action.length && !inbox.staff.length && !inbox.updates.length;
  return (
    <>
      <div className="fixed inset-0 z-40 bg-[rgb(4_8_14/.45)]" onClick={onClose} aria-hidden="true" />
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Inbox" className="card fixed bottom-[max(12px,env(safe-area-inset-bottom))] right-3 top-3 z-50 flex w-[min(430px,calc(100vw-24px))] flex-col bg-surface-1 shadow-[var(--shadow-dialog)] outline-none min-[961px]:top-[72px]">
        <div className="flex items-center justify-between px-5 pb-2 pt-4">
          <h2 className="display text-2xl">Inbox</h2>
          <button type="button" className="btn btn-sm btn-ghost size-9 p-0" aria-label="Close inbox" onClick={onClose}><Icon name="x" size={16} /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 pb-5">
          {empty ? <p className="py-10 text-center text-muted">You&apos;re all caught up.</p> : null}
          {groups.map(([h, items]) => items.length ? (
            <section key={h} aria-label={h}>
              <p className="eyebrow mb-2 mt-4">{h}</p>
              <ul className="space-y-2">{items.map((it) => <InboxRow key={it.id} it={it} onGo={onClose} />)}</ul>
            </section>
          ) : null)}
        </div>
      </div>
    </>
  );
}

type Results = {
  games: { slug: string; title: string; sub: string; coverUrl: string | null; thumbArtId: string | null }[];
  projects: { slug: string; name: string; sub: string }[];
  members: { id: string; name: string | null; image: string | null }[];
  actions: { label: string; href: string; hint: string }[];
};

function SearchPalette({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [res, setRes] = useState<Results | null>(null);
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { input.current?.focus(); }, []);
  useEffect(() => {
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: ctl.signal }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j) { setRes(j); setSel(0); } }).catch(() => {});
    }, 140);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [q]);
  const flat: { group: string; key: string; href: string; label: string; sub: string; art?: Results["games"][number]; avatar?: Results["members"][number] }[] = res ? [
    ...res.games.map((g) => ({ group: "Games", key: `g${g.slug}`, href: `/games/${g.slug}`, label: g.title, sub: g.sub, art: g })),
    ...res.projects.map((p) => ({ group: "Projects", key: `p${p.slug}`, href: `/projects/${p.slug}`, label: p.name, sub: p.sub })),
    ...res.members.map((m) => ({ group: "Members", key: `m${m.id}`, href: `/members/${m.id}`, label: m.name ?? "Member", sub: "Pod member", avatar: m })),
    ...res.actions.map((a) => ({ group: "Actions", key: `a${a.href}`, href: a.href, label: a.label, sub: a.hint })),
  ] : [];
  const go = (href: string) => { onClose(); router.push(href); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") onClose();
    else if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(s + 1, flat.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
    else if (e.key === "Enter" && flat[sel]) { e.preventDefault(); go(flat[sel].href); }
  };
  return (
    <>
      <div className="fixed inset-0 z-40 bg-[rgb(4_8_14/.55)]" onClick={onClose} aria-hidden="true" />
      <div role="dialog" aria-modal="true" aria-label="Search Reef" className="card fixed left-1/2 top-[10vh] z-50 w-[min(720px,calc(100vw-24px))] -translate-x-1/2 bg-surface-1 p-3 shadow-[var(--shadow-dialog)]" onKeyDown={onKey}>
        <label className="flex h-12 items-center gap-3 rounded-[var(--radius-control)] border border-accent bg-bg px-3">
          <Icon name="search" size={18} className="text-muted" />
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Games, members, projects, actions" aria-label="Search Reef" role="combobox" aria-expanded="true" aria-controls="reef-search-list" aria-activedescendant={flat[sel] ? `rs-${flat[sel].key}` : undefined} className="min-w-0 flex-1 bg-transparent text-base outline-none" />
          <span className="kbd">Esc</span>
        </label>
        <ul id="reef-search-list" role="listbox" className="mt-2 max-h-[60vh] overflow-y-auto">
          {flat.map((r, i) => (
            <li key={r.key} role="presentation">
              {i === 0 || flat[i - 1].group !== r.group ? <p className="eyebrow mx-2 mb-1 mt-3">{r.group}</p> : null}
              <button type="button" id={`rs-${r.key}`} role="option" aria-selected={i === sel} onMouseEnter={() => setSel(i)} onClick={() => go(r.href)} className={`flex w-full items-center gap-3 rounded-[var(--radius-control)] px-2 py-2 text-left ${i === sel ? "bg-surface-3 outline outline-2 outline-accent" : ""}`}>
                {r.art ? <span className="relative h-8 w-14 shrink-0 overflow-hidden rounded-[3px]"><CoverArt game={{ ...r.art, coverVideoUrl: null }} sizes="56px" video="none" /></span>
                  : r.avatar ? <Avatar name={r.avatar.name} image={r.avatar.image} size={32} />
                  : <span className="grid size-8 shrink-0 place-items-center rounded-full border border-line text-muted"><Icon name={r.group === "Projects" ? "folder" : "arrow"} size={14} /></span>}
                <span className="min-w-0"><span className="block truncate font-semibold">{r.label}</span><span className="mono block truncate text-xs text-muted">{r.sub}</span></span>
              </button>
            </li>
          ))}
          {res && !flat.length ? <li className="px-2 py-8 text-center text-muted">Nothing matches “{q}”.</li> : null}
        </ul>
      </div>
    </>
  );
}

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [onClose]);
  return (
    <>
      <div className="fixed inset-0 z-40 bg-[rgb(4_8_14/.55)]" onClick={onClose} aria-hidden="true" />
      <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-x-0 bottom-0 z-50 rounded-t-[10px] border-t border-line bg-surface-1 px-4 pb-[calc(84px+env(safe-area-inset-bottom))] pt-4">
        <p className="eyebrow mb-2 px-2">{title}</p>
        {children}
      </div>
    </>
  );
}

export function Shell({ user, staffLabel, announcement, inbox, cont, children }: {
  user: { id: string; name: string | null; image: string | null };
  /** "Owner" | "Admin" | "Mod" | null */
  staffLabel: string | null;
  announcement: Announcement;
  inbox: Inbox;
  cont: ContinueGame;
  children: ReactNode;
}) {
  const path = usePathname();
  const [panel, setPanel] = useState<null | "inbox" | "search" | "workshop" | "more">(null);
  const close = useCallback(() => setPanel(null), []);
  useEffect(() => setPanel(null), [path]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPanel((p) => (p === "search" ? null : "search")); }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);

  const sec = section(path);
  const staffCount = inbox.staff.length;
  const staffItems = STAFF.map((s) => (s.href === "/admin" ? { ...s, count: staffCount } : s));
  const playing = /^\/games\/[^/]+\/play(\/|$)/.test(path);
  const overlays = (
    <>
      {panel === "inbox" ? <InboxDrawer inbox={inbox} onClose={close} /> : null}
      {panel === "search" ? <SearchPalette onClose={close} /> : null}
    </>
  );

  // The play page draws its own 48px session strip; the masthead steps aside for the game.
  if (playing) return (
    <HudContext.Provider value={{ inboxCount: inbox.count, announcement, open: setPanel }}>
      <main id="main">{children}</main>{overlays}
    </HudContext.Provider>
  );

  const inboxBtn = (compact: boolean) => (
    <button type="button" onClick={() => setPanel(panel === "inbox" ? null : "inbox")} aria-expanded={panel === "inbox"} aria-label={`Inbox, ${inbox.count} need${inbox.count === 1 ? "s" : ""} you`} className={compact ? "relative grid size-11 place-items-center text-muted" : "btn relative"}>
      <Icon name="bell" size={compact ? 22 : 17} />{!compact ? " Inbox" : null}
      {inbox.count ? <span className="absolute -right-1.5 -top-1.5"><Count n={inbox.count} /></span> : null}
    </button>
  );

  return (
    <div className="min-h-dvh">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-[60] focus:rounded focus:bg-surface-1 focus:px-3 focus:py-2">Skip to content</a>

      {/* Desktop masthead */}
      <header className="sticky top-0 z-30 hidden h-16 items-center gap-2 border-b border-line bg-[#0b121d] px-5 min-[961px]:flex xl:px-7">
        <Link href="/store" className="mr-3 shrink-0 xl:mr-5" aria-label="The Reef home"><Brand size={19} /></Link>
        <nav aria-label="Main" className="flex h-full items-stretch">
          <Link href="/store" className={`hud-tab ${sec === "discover" ? "is-active" : ""}`} aria-current={sec === "discover" ? "page" : undefined}>Discover</Link>
          <Link href="/library" className={`hud-tab ${sec === "library" ? "is-active" : ""}`} aria-current={sec === "library" ? "page" : undefined}>Library</Link>
          <NavMenu label="Workshop" items={WORKSHOP} active={sec === "workshop"} />
          {staffLabel ? <NavMenu label="Staff" items={staffItems} active={sec === "staff"} count={staffCount} /> : null}
        </nav>
        <div className="ml-auto flex items-center gap-2.5">
          {cont ? (
            <Link href={`/games/${cont.slug}/play`} className="btn hidden gap-2.5 pl-1.5 min-[1360px]:inline-flex" title={`Continue ${cont.title}`}>
              <span className="relative h-[26px] w-11 overflow-hidden rounded-[3px]"><CoverArt game={cont} sizes="44px" video="none" /></span>
              <span className="text-left leading-[1.1]"><span className="eyebrow block text-[9px]">Continue</span><span className="block max-w-[140px] truncate text-sm">{cont.title}</span></span>
            </Link>
          ) : null}
          <button type="button" onClick={() => setPanel("search")} className="flex h-10 w-[clamp(180px,22vw,360px)] items-center gap-2.5 rounded-[var(--radius-control)] border border-line bg-[rgb(9_14_23/.6)] px-3 text-sm text-muted hover:border-line-control" aria-label="Search Reef (Ctrl+K)">
            <Icon name="search" size={16} /><span className="flex-1 text-left">Search Reef</span><span className="kbd">Ctrl K</span>
          </button>
          {inboxBtn(false)}
          <AccountMenu user={user} staffLabel={staffLabel} />
        </div>
      </header>

      {/* Phone utility row */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-[#0b121d] px-3 min-[961px]:hidden">
        <Link href="/store" aria-label="The Reef home"><Brand size={16} /></Link>
        <div className="flex items-center gap-1">
          <button type="button" className="grid size-11 place-items-center text-muted" aria-label="Search Reef" onClick={() => setPanel("search")}><Icon name="search" size={22} /></button>
          {inboxBtn(true)}
          <AccountMenu user={user} staffLabel={staffLabel} compact />
        </div>
      </header>

      {announcement ? (
        <div role="status" className={`flex items-start gap-3 border-b px-4 py-2.5 text-sm sm:px-8 ${announcement.tone === "alert" ? "border-[color-mix(in_srgb,var(--danger)_35%,transparent)] bg-danger-bg text-danger" : "border-line bg-info-bg text-info"}`}>
          <Icon name="megaphone" size={16} className="mt-0.5 shrink-0" />
          <p className="min-w-0"><strong className="mr-2 font-semibold">{announcement.tone === "alert" ? "Staff alert" : "Staff notice"}</strong>{announcement.text}</p>
        </div>
      ) : null}

      <main id="main" className="arrival mx-auto max-w-[1640px] px-4 py-8 pb-28 sm:px-8 lg:px-10 lg:py-10 min-[961px]:pb-10">{children}</main>

      {/* Phone bottom tabs */}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-[rgb(11_18_29/.97)] pb-[env(safe-area-inset-bottom)] min-[961px]:hidden">
        {([["Discover", "compass", "/store", sec === "discover"], ["Library", "library", "/library", sec === "library"]] as const).map(([l, ic, href, on]) => (
          <Link key={l} href={href} aria-current={on ? "page" : undefined} className={`hud-btab ${on ? "is-active" : ""}`}><Icon name={ic} size={22} />{l}</Link>
        ))}
        <button type="button" className={`hud-btab ${sec === "workshop" ? "is-active" : ""}`} aria-expanded={panel === "workshop"} onClick={() => setPanel(panel === "workshop" ? null : "workshop")}><Icon name="folder" size={22} />Workshop</button>
        <button type="button" className={`hud-btab ${sec === "staff" ? "is-active" : ""}`} aria-expanded={panel === "more"} onClick={() => setPanel(panel === "more" ? null : "more")}><span className="relative"><Icon name="more" size={22} />{staffCount ? <span className="absolute -right-3 -top-2"><Count n={staffCount} tone="warning" /></span> : null}</span>More</button>
      </nav>
      {panel === "workshop" ? (
        <Sheet title="Workshop" onClose={close}>{WORKSHOP.map((it) => <Link key={it.href} href={it.href} className="hud-pop-item"><Icon name={it.icon} size={18} /> {it.label}</Link>)}</Sheet>
      ) : null}
      {panel === "more" ? (
        <Sheet title="More" onClose={close}>
          {cont ? <Link href={`/games/${cont.slug}/play`} className="hud-pop-item"><Icon name="play" size={18} /> Continue {cont.title}</Link> : null}
          <Link href={`/members/${user.id}`} className="hud-pop-item"><Icon name="user" size={18} /> Your profile</Link>
          {staffLabel ? staffItems.map((it) => <Link key={it.href} href={it.href} className="hud-pop-item"><Icon name={it.icon} size={18} /> <span className="flex-1">{it.label}</span><Count n={it.count ?? 0} tone="warning" /></Link>) : null}
          <div className="px-1.5 py-1"><PauseArtToggle /></div>
          <form action={signOutAction}><button className="hud-pop-item w-full"><Icon name="x" size={18} /> Sign out</button></form>
        </Sheet>
      ) : null}
      {overlays}
    </div>
  );
}
