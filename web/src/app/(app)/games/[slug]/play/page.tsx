import { notFound } from "next/navigation";
import { GamePlayer } from "@/components/game-player";
import { canPlayBuild, isPlayable, playToken } from "@/lib/play";
import { getCloudSave, syncAchievements } from "@/lib/play-data";
import { db } from "@/lib/db";
import { parseSupports } from "@/lib/addons";
import { requireUser } from "@/lib/session";

export default async function PlayPage({ params, searchParams }: PageProps<"/games/[slug]/play">) {
  const user = await requireUser();
  const { slug } = await params;
  const { build: wanted } = await searchParams;
  const game = await db.game.findUnique({
    where: { slug },
    include: { builds: { where: { scanStatus: "CLEAN" }, orderBy: { createdAt: "desc" } } },
  });
  if (!game) notFound();

  // The release by default; testers can pass ?build=<id> to try a Clean candidate.
  const id = typeof wanted === "string" ? wanted : game.releasedBuildId;
  const build = id ? game.builds.find((b) => b.id === id) : null;
  if (!build || !(await canPlayBuild(user, build.id)) || !(await isPlayable(build.storagePath))) notFound();

  const src = `/play/${build.id}/${playToken(build.id, user)}/index.html`;
  const isRelease = build.id === game.releasedBuildId;
  // The release's reef.json defines the achievements (picked up here, so no extra release step).
  const channel = isRelease ? "release" : "test";
  const [cloud, , note, patch, playedBefore] = await Promise.all([
    getCloudSave(user.id, game.id, channel),
    isRelease ? syncAchievements(game.id, build.storagePath) : null,
    db.gameNote.findUnique({ where: { userId_gameId: { userId: user.id, gameId: game.id } } }),
    db.post.findFirst({ where: { buildId: build.id, kind: "PATCH" }, orderBy: { createdAt: "desc" } }),
    db.playSession.findFirst({ where: { userId: user.id, gameId: game.id, buildId: { not: build.id } }, select: { id: true } }),
  ]);
  // "What's new" only for members coming back from an earlier version.
  const whatsNew = patch && playedBefore ? { id: patch.id, title: patch.title, body: patch.body.slice(0, 600) } : null;

  // The shell steps aside on this route; the player draws its own session strip.
  return (
    <GamePlayer
      src={src} slug={game.slug} title={game.title} buildId={build.id} version={build.version} cloud={cloud} userId={user.id} channel={channel}
      gameId={game.id} note={note ? { body: note.body, at: note.updatedAt.toISOString() } : null} supports={parseSupports(build.supports)} whatsNew={whatsNew}
    />
  );
}
