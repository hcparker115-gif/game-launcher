import Link from "next/link";
import { notFound } from "next/navigation";
import { ArtImage, Sparks } from "@/components/art";
import { removeArt } from "@/app/art-actions";
import { ArtworkPanel } from "@/components/artwork-panel";
import { Icon } from "@/components/icons";
import { Avatar, EmptyState, GameCard, UserArt } from "@/components/ui";
import { cache } from "react";
import { db } from "@/lib/db";
import { visibleGames } from "@/lib/queries";
import { getUser, requireUser } from "@/lib/session";
import { effectiveRole, ROLE_LABEL } from "@/lib/staff";
import { fmtPlaytime } from "@/lib/play-data";
import { setPlayActivityVisible } from "@/app/play-actions";

/** The member, if this viewer may see their page (suspended members: staff only). Shared by metadata and page. */
const loadMember = cache(async (id: string, viewerIsStaff: boolean) => {
  const member = await db.user.findUnique({ where: { id } });
  return !member || (member.bannedAt && !viewerIsStaff) ? null : member;
});

export async function generateMetadata({ params }: PageProps<"/members/[id]">) {
  const viewer = await getUser();
  const { id } = await params;
  const u = viewer ? await loadMember(id, viewer.isStaff) : null;
  return { title: u?.name ?? "Member" };
}

const fmtMonth = (d: Date) => d.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

export default async function MemberPage({ params }: PageProps<"/members/[id]">) {
  const viewer = await requireUser();
  const { id } = await params;
  // Suspended members' pages are only visible to staff.
  const member = await loadMember(id, viewer.isStaff);
  if (!member) notFound();
  const isMe = member.id === viewer.id;
  const role = effectiveRole(member);

  // Only games the viewer could see anyway.
  const visible = await visibleGames(viewer.id);
  const games = visible.filter((g) => g.ownerId === member.id);
  // Play stats, only counting games this viewer can see.
  // Members can hide their activity; they and staff still see it.
  const showActivity = member.showPlayActivity || isMe || viewer.isStaff;
  const visibleIds = showActivity ? visible.map((g) => g.id) : [];
  const [played, unlocks, reviewCount] = await Promise.all([
    db.playSession.aggregate({ where: { userId: member.id, gameId: { in: visibleIds } }, _sum: { seconds: true } }),
    db.userAchievement.findMany({
      where: { userId: member.id, achievement: { gameId: { in: visibleIds } } },
      include: { achievement: { include: { game: { select: { title: true, slug: true } } } } },
      orderBy: { unlockedAt: "desc" },
    }),
    db.review.count({ where: { userId: member.id, hiddenAt: null, gameId: { in: visibleIds } } }),
  ]);
  // A hidden achievement stays a secret unless the viewer has unlocked it too.
  const viewerUnlocked = new Set(isMe ? unlocks.map((u) => u.achievementId) : (await db.userAchievement.findMany({ where: { userId: viewer.id, achievementId: { in: unlocks.map((u) => u.achievementId) } }, select: { achievementId: true } })).map((u) => u.achievementId));

  return (
    <div className="space-y-8">
      <section className="card bracket relative overflow-hidden bg-[#080f1a]">
        <div className="absolute inset-0 -z-10">
          {member.bannerArtId ? (
            <UserArt id={member.bannerArtId} kind="BANNER" sizes="(min-width: 1480px) 1240px, 100vw" priority />
          ) : (
            <ArtImage id="hero-last-lantern" sizes="(min-width: 1480px) 1240px, 100vw" position="62% 45%" priority />
          )}
          <Sparks />
          <div className="scrim absolute inset-0" />
        </div>
        <div className="relative flex min-h-[340px] flex-col justify-end gap-4 p-7 text-[var(--on-art)] sm:flex-row sm:items-end sm:p-11">
          <div className="rounded-full ring-2 ring-[rgb(243_247_255/.5)]"><Avatar name={member.name} image={member.image} size={88} /></div>
          <div className="min-w-0">
            <p className="kicker mb-2"><Icon name="users" size={14} /> Pod member since {fmtMonth(member.createdAt)}</p>
            <h1 className="display silver text-[length:var(--type-hero)] leading-none">{member.name ?? "Unknown"}</h1>
            <div className="mt-3 flex flex-wrap gap-2">
              {role ? <span className="pill badge-info">Reef {ROLE_LABEL[role]?.toLowerCase()}</span> : null}
              {member.bannedAt ? <span className="pill badge-quarantined">Suspended</span> : null}
              {isMe ? <a href="#customize" className="pill">Customize your page</a> : null}
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[1.65fr_.9fr]">
        <div className="space-y-5 max-lg:order-2">
          <section>
            <h2 className="display mb-4 text-3xl">Games</h2>
            {games.length ? (
              <div className="grid gap-5 sm:grid-cols-2">
                {games.map((g) => <GameCard key={g.id} game={g} scan={g.builds[0]?.scanStatus} />)}
              </div>
            ) : (
              <EmptyState title="No games yet">
                <p>{isMe ? "Games you publish show up here." : `${member.name ?? "This member"} hasn't published a game you can see.`}</p>
                {isMe ? <Link className="btn btn-primary mt-5" href="/upload"><Icon name="upload" /> Publish a game</Link> : null}
              </EmptyState>
            )}
          </section>

          {isMe ? (
            <div id="customize" className="scroll-mt-24">
              <ArtworkPanel
                target={{ type: "profile", userId: member.id }}
                autoApprove={viewer.isStaff}
                title="Customize your page"
                intro="Choose a profile picture, a banner for the top of your page and a tall side banner. Each one opens an editor so you can frame it."
              />
            </div>
          ) : null}
        </div>

        <aside className="space-y-5 max-lg:order-1">
          {member.sideArtId ? (
            <div className="card bracket relative aspect-[2/3] overflow-hidden">
              <UserArt id={member.sideArtId} kind="SIDEBAR" sizes="(min-width: 1024px) 420px, 100vw" alt={`${member.name ?? "Member"}'s side banner`} />
            </div>
          ) : null}
          <section className="card card-pad">
            <h2>At a glance</h2>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-muted">Games</dt><dd className="display text-2xl">{games.length}</dd></div>
              {showActivity ? (
                <>
                  <div><dt className="text-muted">Played</dt><dd className="display text-2xl">{fmtPlaytime(played._sum.seconds ?? 0)}</dd></div>
                  <div><dt className="text-muted">Achievements</dt><dd className="display text-2xl">{unlocks.length}</dd></div>
                  <div><dt className="text-muted">Reviews</dt><dd className="display text-2xl">{reviewCount}</dd></div>
                </>
              ) : null}
              {isMe || viewer.isStaff ? (
                <div><dt className="text-muted">Projects started</dt><dd className="display text-2xl">{await db.project.count({ where: { ownerId: member.id } })}</dd></div>
              ) : null}
            </dl>
            {isMe ? (
              <form action={setPlayActivityVisible.bind(null, !member.showPlayActivity)} className="mt-4 border-t border-line pt-3">
                <button className="btn btn-sm" aria-pressed={member.showPlayActivity}>
                  <Icon name={member.showPlayActivity ? "eyeOff" : "check"} size={14} /> {member.showPlayActivity ? "Hide my play activity from others" : "Show my play activity to others"}
                </button>
                <p className="mt-1 text-xs text-muted">{member.showPlayActivity ? "Others can see your playtime, achievements and review count." : "Only you and staff see your playtime and achievements."}</p>
              </form>
            ) : null}
            {viewer.isStaff ? (
              <p className="mono mt-4 border-t border-line pt-3 text-xs text-muted">
                Staff view · Discord {member.discordId ?? "none"} · <Link className="link" href={`/admin/log?user=${member.id}`}>activity</Link> · <Link className="link" href={`/admin/members?q=${encodeURIComponent(member.name ?? member.id)}`}>manage</Link>
              </p>
            ) : null}
            {viewer.isStaff && !isMe && (member.avatarArtId || member.bannerArtId || member.sideArtId) ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {member.avatarArtId ? <form action={removeArt.bind(null, member.avatarArtId, "APPROVED")}><button className="btn btn-sm">Take down picture</button></form> : null}
                {member.bannerArtId ? <form action={removeArt.bind(null, member.bannerArtId, "APPROVED")}><button className="btn btn-sm">Take down banner</button></form> : null}
                {member.sideArtId ? <form action={removeArt.bind(null, member.sideArtId, "APPROVED")}><button className="btn btn-sm">Take down side banner</button></form> : null}
              </div>
            ) : null}
          </section>
          {unlocks.length ? (
            <section className="card card-pad">
              <h2>Recent achievements</h2>
              <ul className="mt-3 space-y-3">
                {unlocks.slice(0, 6).map((u) => (
                  <li key={u.achievementId} className="flex items-start gap-3 text-sm">
                    <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-[4px] border border-[var(--ember)] text-[var(--ember)]"><Icon name="star" size={14} /></span>
                    <div className="min-w-0">
                      <p className="font-semibold">{u.achievement.hidden && !viewerUnlocked.has(u.achievementId) ? "Hidden achievement" : u.achievement.name}</p>
                      <p className="mono text-xs text-muted"><Link href={`/games/${u.achievement.game.slug}`} className="hover:text-accent">{u.achievement.game.title}</Link></p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
