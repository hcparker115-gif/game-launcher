import Link from "next/link";
import { Icon } from "@/components/icons";
import { ArtBanner, EmptyState, GameCard } from "@/components/ui";
import { parseJsonList } from "@/lib/domain";
import { facets, visibleGames } from "@/lib/queries";
import { requireUser } from "@/lib/session";
import { cardExtras, fmtPlaytime, playtimeByGame } from "@/lib/play-data";
import { ACCESS_TAGS, DEVICES, parseAccess, parseDevices } from "@/lib/addons";
import { db } from "@/lib/db";

export const metadata = { title: "Discover" };

export default async function StorePage({ searchParams }: PageProps<"/store">) {
  const user = await requireUser();
  const sp = await searchParams;
  const q = String(sp.q ?? "").trim().toLowerCase();
  const tag = String(sp.tag ?? "");
  const tool = String(sp.tool ?? "");
  const dev = DEVICES.some((d) => d.id === sp.dev) ? String(sp.dev) : "";
  const acc = ([] as unknown[]).concat(sp.acc ?? []).map(String).filter((a) => ACCESS_TAGS.some((t) => t.id === a));

  const all = await visibleGames(user.id);
  const { tags, tools } = facets(all);
  const featured = all.find((g) => g.featuredAt) ?? null;
  const filtering = !!(q || tag || tool || dev || acc.length);
  // Works-on and accessibility come from each game's current release.
  const rel = await db.build.findMany({ where: { id: { in: all.map((g) => g.releasedBuildId).filter(Boolean) as string[] } }, select: { gameId: true, devices: true, access: true } });
  const info = new Map(rel.map((b) => [b.gameId, { devices: parseDevices(b.devices), access: parseAccess(b.access) }]));
  const games = all.filter((g) => {
    if (q && !`${g.title} ${g.tagline} ${g.project?.name ?? ""} ${g.owner.name ?? ""}`.toLowerCase().includes(q)) return false;
    if (tag && !parseJsonList(g.tags).includes(tag)) return false;
    if (tool && !parseJsonList(g.aiTools).includes(tool)) return false;
    const gi = info.get(g.id);
    if (dev && !(gi?.devices[dev as keyof typeof gi.devices] === "ready" || gi?.devices[dev as keyof typeof gi.devices] === "playable")) return false;
    if (acc.some((a) => !gi?.access.includes(a as never))) return false;
    return true;
  });
  const firstName = user.name?.split(/\s+/)[0] ?? "diver";
  const [{ scores, playable }, week] = await Promise.all([cardExtras(all), playtimeByGame(7)]);
  // "Popular in The Pod": most minutes played in the browser this week.
  // Needs two different players, so one member can't put a game here alone.
  const wk = (id: string) => week.get(id) ?? { seconds: 0, players: 0 };
  const popular = all.filter((g) => wk(g.id).players >= 2 && wk(g.id).seconds >= 300).sort((a, b) => wk(b.id).seconds - wk(a.id).seconds).slice(0, 3);

  return (
    <>
      <ArtBanner art="hero-last-lantern" video="hero-last-lantern" minH={440} position="60% 40%" priority>
        <p className="kicker mb-4">Welcome back, {firstName}</p>
        {featured ? (
          <>
            <p className="mono mb-2 flex items-center gap-2 text-xs uppercase tracking-[.14em] text-[var(--ember)]"><Icon name="star" size={14} /> Featured by Reef staff</p>
            <h1 className="display silver max-w-xl text-[length:var(--type-hero)]">{featured.title}</h1>
            <p className="mt-4 max-w-md text-lg">{featured.tagline}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href={`/games/${featured.slug}`} className="btn btn-primary btn-lg"><Icon name="arrow" /> Explore game</Link>
              <a href="#browse" className="btn btn-lg btn-on-art">Browse all</a>
            </div>
          </>
        ) : (
          <>
            <h1 className="display silver max-w-xl text-[length:var(--type-hero)]">The Reef</h1>
            <p className="mt-4 max-w-md text-lg">Games made with AI by The Pod. Every build is malware-scanned and checked by staff before it reaches you.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#browse" className="btn btn-primary btn-lg"><Icon name="compass" /> Browse games</a>
              <Link href="/upload" className="btn btn-lg btn-on-art"><Icon name="upload" /> Publish yours</Link>
            </div>
          </>
        )}
      </ArtBanner>

      {popular.length && !filtering ? (
        <section aria-labelledby="popular-title" className="mt-12">
          <p className="kicker mb-2">Played most this week</p>
          <h2 id="popular-title" className="display mb-5 text-3xl">Popular in The Pod</h2>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {popular.map((g) => <GameCard key={g.id} game={g} scan={g.builds[0]?.scanStatus} score={scores.get(g.id)} playable={playable.has(g.id)} note={`${fmtPlaytime(wk(g.id).seconds)} played by ${wk(g.id).players} members this week`} />)}
          </div>
        </section>
      ) : null}

      <section aria-labelledby="browse-title" className="mt-12 scroll-mt-6" id="browse">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="kicker mb-2">Arcade catalog</p>
            <h2 id="browse-title" className="display text-3xl">Browse games</h2>
          </div>
          <p className="mono text-xs text-muted" aria-live="polite">{games.length} game{games.length === 1 ? "" : "s"}</p>
        </div>
        <form className="mb-7 grid gap-3 sm:grid-cols-[1fr_auto_auto_auto_auto] sm:items-end" action="/store#browse">
          <div className="field">
            <label htmlFor="q">Search games</label>
            <div className="relative">
              <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input id="q" name="q" defaultValue={q} placeholder="Title or team" className="input pl-10" />
            </div>
          </div>
          <div className="field">
            <label htmlFor="tag">Genre</label>
            <select id="tag" name="tag" defaultValue={tag} className="input capitalize">
              <option value="">All genres</option>
              {tags.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="tool">Built with</label>
            <select id="tool" name="tool" defaultValue={tool} className="input">
              <option value="">All AI tools</option>
              {tools.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="dev">Plays on</label>
            <select id="dev" name="dev" defaultValue={dev} className="input">
              <option value="">Any device</option>
              {DEVICES.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
            </select>
          </div>
          <button className="btn">Apply</button>
          <details className="sm:col-span-full" open={acc.length > 0}>
            <summary className="link cursor-pointer text-sm font-semibold">Accessibility{acc.length ? ` · ${acc.length} selected` : ""}</summary>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              {ACCESS_TAGS.map((t) => <label key={t.id} className="flex items-center gap-2" title={t.hint}><input type="checkbox" name="acc" value={t.id} defaultChecked={acc.includes(t.id)} /> {t.label}</label>)}
            </div>
            <p className="mt-2 text-xs text-muted">Teams declare these per release. Games that haven&apos;t been checked won&apos;t match.</p>
          </details>
        </form>

        {games.length ? (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {games.map((g) => <GameCard key={g.id} game={g} scan={g.builds[0]?.scanStatus} score={scores.get(g.id)} playable={playable.has(g.id)} phone={info.get(g.id)?.devices.phone === "ready"} />)}
          </div>
        ) : filtering ? (
          <EmptyState title="Nothing surfaced" art="empty-search">
            <p>No games match that search yet.</p>
            <Link href="/store#browse" className="btn btn-on-art mt-5">Clear filters</Link>
          </EmptyState>
        ) : (
          <EmptyState title="The berths are empty" art="empty-library">
            <p>No games have been released to The Pod yet. Be the first to dock one.</p>
            <Link href="/upload" className="btn btn-primary mt-5"><Icon name="upload" /> Publish a game</Link>
          </EmptyState>
        )}
      </section>
    </>
  );
}
