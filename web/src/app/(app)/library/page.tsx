import Link from "next/link";
import { Icon } from "@/components/icons";
import { Avatar, EmptyState, GameCard, PageHeader, timeAgo } from "@/components/ui";
import { db } from "@/lib/db";
import { myStuff, visibleGames } from "@/lib/queries";
import { requireUser } from "@/lib/session";
import { getRole } from "@/lib/access";
import { roleAtLeast } from "@/lib/domain";
import { cardExtras, fmtPlaytime } from "@/lib/play-data";

export const metadata = { title: "Library" };

export default async function LibraryPage() {
  const user = await requireUser();
  const { games, projects } = await myStuff(user.id);
  // Everything below is filtered by what this member can see *now*: a lapsed key
  // or a takedown removes the game from their shelf and feed.
  const allowed = new Set([...(await visibleGames(user.id)).map((g) => g.id), ...games.filter((g) => !g.takenDownAt).map((g) => g.id)]);
  const downloaded = await db.download.findMany({
    where: { userId: user.id, build: { game: { takenDownAt: null } } },
    distinct: ["buildId"],
    orderBy: { createdAt: "desc" },
    take: 12,
    include: { build: { include: { game: { include: { owner: { select: { name: true } }, project: { select: { name: true, slug: true } } } } } } },
  });
  const played = [...new Map(downloaded.filter((d) => allowed.has(d.build.game.id)).map((d) => [d.build.game.id, d])).values()];

  // Recently played in the browser, newest first, with total playtime and achievement progress.
  const sessions = await db.playSession.groupBy({ by: ["gameId"], where: { userId: user.id, gameId: { in: [...allowed] } }, _sum: { seconds: true }, _max: { lastBeatAt: true }, orderBy: { _max: { lastBeatAt: "desc" } }, take: 8 });
  const recentGames = await db.game.findMany({
    where: { id: { in: sessions.map((x) => x.gameId) }, takenDownAt: null },
    include: { owner: { select: { name: true } }, project: { select: { name: true, slug: true } }, builds: { orderBy: { createdAt: "desc" }, take: 1, select: { scanStatus: true } }, _count: { select: { achievements: true } } },
  });
  const myUnlocks = await db.userAchievement.groupBy({ by: ["achievementId"], where: { userId: user.id } });
  const unlockGames = await db.achievement.findMany({ where: { id: { in: myUnlocks.map((u) => u.achievementId) } }, select: { gameId: true } });
  const unlockedBy = new Map<string, number>();
  for (const a of unlockGames) unlockedBy.set(a.gameId, (unlockedBy.get(a.gameId) ?? 0) + 1);
  const recent = sessions.map((x) => ({ s: x, g: recentGames.find((g) => g.id === x.gameId) })).filter((x) => x.g);
  const { scores, playable } = await cardExtras(recentGames);

  // Updates from followed games: each approved release, keyed to its exact build.
  const follows = await db.follow.findMany({ where: { userId: user.id }, select: { gameId: true } });
  const followed = follows.map((f) => f.gameId).filter((id) => allowed.has(id));
  const updates = followed.length
    ? await db.build.findMany({
        where: { gameId: { in: followed }, approvedAt: { not: null }, scanStatus: "CLEAN" },
        select: { id: true, version: true, notes: true, releaseReason: true, approvedAt: true, game: { select: { title: true, slug: true } } },
        orderBy: { approvedAt: "desc" },
        take: 10,
      })
    : [];
  // Round 3: fixes waiting for this member to check, and playtest asks they can answer.
  const toConfirm = await db.report.findMany({
    where: { userId: user.id, status: "FIXED", gameId: { in: [...allowed] } },
    select: { id: true, happened: true, version: true, fixNote: true, fixedIn: { select: { version: true } }, game: { select: { title: true, slug: true } } },
    orderBy: { createdAt: "desc" }, take: 10,
  });
  const askBuilds = await db.build.findMany({
    where: { gameId: { in: [...allowed] }, scanStatus: "CLEAN", playtestQuestion: { not: "" }, OR: [{ playtestUntil: null }, { playtestUntil: { gt: new Date() } }], game: { takenDownAt: null } },
    select: { id: true, version: true, playtestQuestion: true, playtestMinutes: true, game: { select: { id: true, title: true, slug: true, releasedBuildId: true } } },
    orderBy: { createdAt: "desc" }, take: 20,
  });
  const playtests = (await Promise.all(askBuilds.filter((b) => b.game.releasedBuildId !== b.id).map(async (b) =>
    user.isStaff || roleAtLeast((await getRole(user.id, { gameId: b.game.id }))?.role, "TESTER") ? b : null))).filter((b) => b !== null).slice(0, 6);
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
          {recent.length ? (
            <section>
              <h2 className="display mb-4 text-3xl">Recently played</h2>
              <div className="grid gap-5 sm:grid-cols-2">
                {recent.map(({ s, g }) => (
                  <GameCard
                    key={g!.id}
                    game={g!}
                    scan={g!.builds[0]?.scanStatus}
                    score={scores.get(g!.id)}
                    playable={playable.has(g!.id)}
                    note={`${fmtPlaytime(s._sum.seconds ?? 0)} played${g!._count.achievements ? ` · ${unlockedBy.get(g!.id) ?? 0}/${g!._count.achievements} achievements` : ""}${s._max.lastBeatAt ? ` · ${timeAgo(s._max.lastBeatAt)}` : ""}`}
                  />
                ))}
              </div>
            </section>
          ) : null}
          {played.length || !recent.length ? (
          <section>
            <h2 className="display mb-4 text-3xl">Downloaded</h2>
            {played.length ? (
              <div className="grid gap-5 sm:grid-cols-2">
                {played.map((d) => <GameCard key={d.id} game={d.build.game} scan={d.build.scanStatus} />)}
              </div>
            ) : (
              <EmptyState title="Your berth is empty" art="empty-library"><p>Games you play or download land here.</p><Link className="btn btn-primary mt-5" href="/store"><Icon name="compass" /> Find something to play</Link></EmptyState>
            )}
          </section>
          ) : null}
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
          {toConfirm.length ? (
            <section className="card card-pad border-l-4 border-l-[var(--accent)]">
              <h2>Fixes to confirm</h2>
              <p className="mt-1 text-xs text-muted">The team says these are fixed. Play the new build and let them know.</p>
              <ul className="mt-3">
                {toConfirm.map((r) => (
                  <li key={r.id} className="row-line py-3 text-sm">
                    <Link href={`/games/${r.game.slug}`} className="font-semibold hover:text-accent">{r.game.title}</Link>
                    <span className="mono ml-2 text-xs text-muted">v{r.version} → v{r.fixedIn?.version ?? "?"}</span>
                    <p className="mt-1 line-clamp-2 text-muted">{r.happened}</p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {playtests.length ? (
            <section className="card card-pad">
              <h2>Playtest calls</h2>
              <ul className="mt-3">
                {playtests.map((b) => (
                  <li key={b.id} className="row-line py-3 text-sm">
                    <p className="flex flex-wrap items-center gap-2">
                      <Link href={`/games/${b.game.slug}`} className="font-semibold hover:text-accent">{b.game.title}</Link>
                      <span className="tag">v{b.version}</span>
                      {b.playtestMinutes ? <span className="mono text-xs text-muted">~{b.playtestMinutes} min</span> : null}
                    </p>
                    <p className="mt-1">{b.playtestQuestion}</p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <section className="card card-pad">
            <h2>Updates from games you follow</h2>
            <ul className="mt-3">
              {updates.map((u) => (
                <li key={u.id} className="row-line py-3 text-sm">
                  <p className="flex flex-wrap items-center gap-2">
                    <Link href={`/games/${u.game.slug}`} className="font-semibold hover:text-accent">{u.game.title}</Link>
                    <span className="tag">v{u.version}</span>
                    {u.approvedAt ? <span className="mono text-xs text-muted">{timeAgo(u.approvedAt)}</span> : null}
                  </p>
                  <p className="mt-1 line-clamp-3 whitespace-pre-line text-muted">{u.notes || "New release is out."}</p>
                  {u.releaseReason ? <p className="mt-1 text-xs text-warning">Rolled back: {u.releaseReason}</p> : null}
                </li>
              ))}
              {!updates.length ? <li className="py-3 text-muted">{followed.length ? "No updates yet." : "Follow a game from its page and its releases and patch notes show up here."}</li> : null}
            </ul>
          </section>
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
