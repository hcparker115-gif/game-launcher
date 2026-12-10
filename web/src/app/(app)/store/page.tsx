import Link from "next/link";
import { Icon } from "@/components/icons";
import { coverStyle, EmptyState, GameCard, PageHeader } from "@/components/ui";
import { parseJsonList } from "@/lib/domain";
import { facets, visibleGames } from "@/lib/queries";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Discover" };

export default async function StorePage({ searchParams }: PageProps<"/store">) {
  const user = await requireUser();
  const sp = await searchParams;
  const q = String(sp.q ?? "").trim().toLowerCase();
  const tag = String(sp.tag ?? "");
  const tool = String(sp.tool ?? "");

  const all = await visibleGames(user.id);
  const { tags, tools } = facets(all);
  const featured = all[0];
  const games = all.filter((g) => {
    if (q && !`${g.title} ${g.tagline} ${g.project?.name ?? ""} ${g.owner.name ?? ""}`.toLowerCase().includes(q)) return false;
    if (tag && !parseJsonList(g.tags).includes(tag)) return false;
    if (tool && !parseJsonList(g.aiTools).includes(tool)) return false;
    return true;
  });

  return (
    <>
      <PageHeader eyebrow="Arcade catalog" title="Discover" />

      {featured ? (
        <section className="cover grain relative mb-12 overflow-hidden rounded-[var(--radius-feature)]" style={coverStyle(featured)}>
          <div className="scrim absolute inset-0" />
          <div className="relative flex min-h-[380px] flex-col justify-end p-8 text-[var(--on-art)] sm:p-11">
            <p className="mono mb-4 flex items-center gap-2 text-xs uppercase tracking-[.14em]"><Icon name="spark" size={16} /> Featured game</p>
            <h2 className="display max-w-xl text-[length:var(--type-hero)] uppercase">{featured.title}</h2>
            <p className="mt-4 max-w-md text-lg">{featured.tagline}</p>
            <div className="mt-7">
              <Link href={`/games/${featured.slug}`} className="btn btn-primary btn-lg"><Icon name="arrow" /> Explore game</Link>
            </div>
            <p className="mono absolute bottom-5 right-6 rounded bg-black/60 px-2 py-1 text-xs uppercase">
              {featured.project?.name ?? featured.owner.name} / v{featured.builds[0]?.version ?? "—"}
            </p>
          </div>
        </section>
      ) : null}

      <section aria-labelledby="browse">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 id="browse" className="display text-4xl">Browse games</h2>
          <p className="mono text-xs text-muted" aria-live="polite">{games.length} game{games.length === 1 ? "" : "s"}</p>
        </div>
        <form className="mb-6 grid gap-3 sm:grid-cols-[1fr_auto_auto_auto] sm:items-end">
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
          <button className="btn h-[2.6rem]">Apply</button>
        </form>

        {games.length ? (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {games.map((g) => <GameCard key={g.id} game={g} scan={g.builds[0]?.scanStatus} />)}
          </div>
        ) : (
          <EmptyState title="Nothing matches">
            <Link href="/store" className="link">Clear filters</Link>
          </EmptyState>
        )}
      </section>
    </>
  );
}
