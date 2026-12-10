import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Icon } from "@/components/icons";
import { CoverArt, EmptyState, PageHeader, ScanBadge, timeAgo } from "@/components/ui";
import { restoreGame, setAnnouncement, takeDownGame, toggleFeatured } from "@/app/staff-actions";
import { db } from "@/lib/db";
import { requireStaffPage } from "@/lib/session";

export const metadata = { title: "Games · Staff" };

const SHOW = [
  { id: "all", label: "All games" },
  { id: "live", label: "Live" },
  { id: "review", label: "Waiting for review" },
  { id: "featured", label: "Featured" },
  { id: "down", label: "Taken down" },
] as const;

/** Staff overview of every game, with feature / take-down controls and the site announcement. */
export default async function StaffGamesPage({ searchParams }: PageProps<"/admin/games">) {
  const user = await requireStaffPage();
  const sp = await searchParams;
  const raw = Array.isArray(sp.show) ? sp.show[0] : sp.show;
  const show = SHOW.some((s) => s.id === raw) ? raw! : "all";

  const where =
    show === "live" ? { status: "PUBLISHED", takenDownAt: null }
    : show === "review" ? { pendingBuildId: { not: null } }
    : show === "featured" ? { featuredAt: { not: null } }
    : show === "down" ? { takenDownAt: { not: null } }
    : {};
  const games = await db.game.findMany({
    where,
    include: {
      owner: { select: { name: true, discordId: true } },
      project: { select: { name: true } },
      builds: { orderBy: { createdAt: "desc" }, take: 1, select: { scanStatus: true, version: true } },
      _count: { select: { builds: true } },
    },
    orderBy: [{ featuredAt: { sort: "desc", nulls: "last" } }, { updatedAt: "desc" }],
    take: 200,
  });
  const ann = await db.siteSetting.findUnique({ where: { key: "announcement" } });
  let annText = "";
  let annTone = "info";
  try {
    const v = ann ? (JSON.parse(ann.value) as { text?: string; tone?: string }) : null;
    annText = v?.text ?? "";
    annTone = v?.tone === "alert" ? "alert" : "info";
  } catch {}

  return (
    <>
      <PageHeader eyebrow="Staff" title="Games" sub="Every game on The Reef, including drafts and anything taken down." />

      {user.isAdmin ? (
        <section className="card card-pad mb-8" aria-labelledby="ann">
          <h2 id="ann" className="flex items-center gap-2"><Icon name="megaphone" /> Site announcement</h2>
          <p className="mt-1 text-sm text-muted">Shows as a banner on every page for every member. Leave it empty and save to remove it.</p>
          <ActionForm action={setAnnouncement} className="mt-4 flex flex-wrap items-end gap-3" submit="Save announcement" submitClass="btn btn-primary">
            <label className="field min-w-0 flex-1 basis-80 text-sm">
              <span className="label">Message</span>
              <input name="text" defaultValue={annText} maxLength={280} className="input" placeholder="e.g. Game jam starts Friday. Builds due Sunday 8pm." />
            </label>
            <label className="field text-sm">
              <span className="label">Style</span>
              <select name="tone" defaultValue={annTone} className="input w-auto">
                <option value="info">Info (blue)</option>
                <option value="alert">Alert (red)</option>
              </select>
            </label>
          </ActionForm>
        </section>
      ) : null}

      <nav className="mb-4 flex flex-wrap gap-2" aria-label="Filter games">
        {SHOW.map((s) => (
          <Link key={s.id} href={`/admin/games${s.id === "all" ? "" : `?show=${s.id}`}`} aria-current={show === s.id ? "page" : undefined} className={`btn btn-sm ${show === s.id ? "btn-primary" : ""}`}>{s.label}</Link>
        ))}
      </nav>

      {games.length ? (
        <ul className="card">
          {games.map((g) => (
            <li key={g.id} className="row-line grid gap-4 p-4 md:grid-cols-[160px_minmax(0,1fr)_auto] md:items-center">
              <Link href={`/games/${g.slug}`} data-art-hover aria-hidden tabIndex={-1} className="group relative block aspect-[16/9] overflow-hidden rounded-[var(--radius-control)] bg-surface-2 max-md:max-w-[280px]">
                <CoverArt game={g} sizes="160px" />
              </Link>
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2">
                  <Link href={`/games/${g.slug}`} className="display text-lg hover:text-accent">{g.title}</Link>
                  {g.featuredAt ? <span className="pill badge-info"><Icon name="star" size={12} /> Featured</span> : null}
                  {g.takenDownAt ? <span className="pill badge-quarantined"><Icon name="eyeOff" size={12} /> Taken down</span> : g.status === "PUBLISHED" ? <span className="pill badge-clean">Live</span> : <span className="pill">{g.status.toLowerCase()}</span>}
                  {g.pendingBuildId ? <span className="pill badge-pending">Review requested</span> : null}
                </p>
                <p className="mono mt-1 truncate text-xs text-muted">
                  {g.project?.name ? `${g.project.name} · ` : ""}{g.owner.name} ({g.owner.discordId ?? "no Discord"}) · {g._count.builds} build{g._count.builds === 1 ? "" : "s"} · updated {timeAgo(g.updatedAt)}
                </p>
                {g.takenDownAt ? <p className="mt-1 text-sm text-danger">{g.takedownReason}</p> : null}
                <div className="mt-2"><ScanBadge status={g.builds[0]?.scanStatus} /> <span className="mono text-xs text-muted">{g.builds[0] ? `latest v${g.builds[0].version}` : ""}</span></div>
              </div>
              <div className="flex flex-wrap items-start gap-2 md:justify-end">
                {g.pendingBuildId ? <Link href="/admin" className="btn btn-sm btn-primary">Review</Link> : null}
                {user.isAdmin && g.status === "PUBLISHED" && !g.takenDownAt ? (
                  <form action={toggleFeatured.bind(null, g.id)}><button className="btn btn-sm"><Icon name="star" size={14} /> {g.featuredAt ? "Unfeature" : "Feature"}</button></form>
                ) : null}
                {g.takenDownAt ? (
                  <form action={restoreGame.bind(null, g.id)}><button className="btn btn-sm">Restore</button></form>
                ) : (
                  <ActionForm action={takeDownGame} className="flex flex-wrap items-center gap-2" submit="Take down" submitClass="btn btn-sm btn-danger" confirm={`Take ${g.title} down? It disappears from Discover and downloads stop.`}>
                    <input type="hidden" name="gameId" value={g.id} />
                    <label className="sr-only" htmlFor={`td-${g.id}`}>Reason for taking down {g.title}</label>
                    <input id={`td-${g.id}`} name="reason" required maxLength={300} placeholder="Reason" className="input min-h-9 w-36 py-1 text-sm" />
                  </ActionForm>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="No games here">Nothing matches this filter yet.</EmptyState>
      )}
    </>
  );
}
