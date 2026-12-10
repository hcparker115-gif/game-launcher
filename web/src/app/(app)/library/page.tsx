import Link from "next/link";
import { Icon } from "@/components/icons";
import { Avatar, EmptyState, GameCard, PageHeader, timeAgo } from "@/components/ui";
import { db } from "@/lib/db";
import { myStuff } from "@/lib/queries";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Library" };

export default async function LibraryPage() {
  const user = await requireUser();
  const { games, projects } = await myStuff(user.id);
  const downloaded = await db.download.findMany({
    where: { userId: user.id, build: { game: { takenDownAt: null } } },
    distinct: ["buildId"],
    orderBy: { createdAt: "desc" },
    take: 12,
    include: { build: { include: { game: { include: { owner: { select: { name: true } }, project: { select: { name: true, slug: true } } } } } } },
  });
  const played = [...new Map(downloaded.map((d) => [d.build.game.id, d])).values()];
  const activity = await db.activity.findMany({
    where: { OR: [{ gameId: { in: games.map((g) => g.id) } }, { projectId: { in: projects.map((p) => p.id) } }] },
    include: { actor: true, game: { select: { title: true, slug: true } }, project: { select: { name: true, slug: true } } },
    orderBy: { createdAt: "desc" },
    take: 12,
  });

  return (
    <>
      <PageHeader eyebrow="Your shelf" title="Library" sub={`Signed in as ${user.name}`} />
      <div className="grid gap-8 xl:grid-cols-[1.65fr_.9fr]">
        <div className="space-y-10">
          <section>
            <h2 className="display mb-4 text-3xl">Downloaded</h2>
            {played.length ? (
              <div className="grid gap-5 sm:grid-cols-2">
                {played.map((d) => <GameCard key={d.id} game={d.build.game} scan={d.build.scanStatus} />)}
              </div>
            ) : (
              <EmptyState title="Your berth is empty" art="empty-library"><p>Games you download land here.</p><Link className="btn btn-primary mt-5" href="/store"><Icon name="compass" /> Find something to play</Link></EmptyState>
            )}
          </section>
          <section>
            <h2 className="display mb-4 text-3xl">Made by you &amp; your teams</h2>
            {games.length ? (
              <div className="grid gap-5 sm:grid-cols-2">
                {games.map((g) => <GameCard key={g.id} game={g} scan={g.builds[0]?.scanStatus} />)}
              </div>
            ) : (
              <EmptyState title="No games yet"><Link className="link" href="/upload">Publish your first game</Link></EmptyState>
            )}
          </section>
        </div>

        <aside className="space-y-5">
          <section className="card card-pad">
            <div className="flex items-center justify-between">
              <h2>My projects</h2>
              <Link href="/projects" className="link text-sm font-semibold">All</Link>
            </div>
            <ul className="mt-3">
              {projects.map((p) => (
                <li key={p.id} className="row-line py-3">
                  <Link href={`/projects/${p.slug}`} className="flex items-center justify-between gap-3 hover:text-accent">
                    <span className="font-semibold">{p.name}</span>
                    <span className="mono flex items-center gap-1 text-xs text-muted"><Icon name="users" size={14} /> {p._count.members + 1}</span>
                  </Link>
                </li>
              ))}
              {!projects.length ? <li className="py-3 text-muted">Not in any projects. Redeem a key or start one.</li> : null}
            </ul>
          </section>
          <section className="card card-pad">
            <h2>Recent activity</h2>
            <ul className="mt-3">
              {activity.map((a) => (
                <li key={a.id} className="row-line flex gap-3 py-3 text-sm">
                  <Avatar name={a.actor.name} image={a.actor.image} size={28} />
                  <div className="min-w-0">
                    <p><strong>{a.actor.name}</strong> {a.summary}</p>
                    <p className="mono mt-0.5 text-xs text-muted">
                      {a.game ? <Link href={`/games/${a.game.slug}`} className="hover:text-accent">{a.game.title}</Link> : a.project ? <Link href={`/projects/${a.project.slug}`} className="hover:text-accent">{a.project.name}</Link> : null} · {timeAgo(a.createdAt)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </>
  );
}
