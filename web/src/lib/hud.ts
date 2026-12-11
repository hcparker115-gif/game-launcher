import "server-only";
// Data for the Soundings HUD: the Inbox, the Continue shortcut and the staff notice.
// Everything is filtered by what the member can see right now.
import { db } from "@/lib/db";
import { getRole } from "@/lib/access";
import { roleAtLeast } from "@/lib/domain";
import { myStuff, visibleGames } from "@/lib/queries";
import type { CurrentUser } from "@/lib/session";

export type Announcement = { text: string; tone: "info" | "alert" } | null;

export async function getAnnouncement(): Promise<Announcement> {
  const row = await db.siteSetting.findUnique({ where: { key: "announcement" } });
  if (!row) return null;
  try {
    const v = JSON.parse(row.value) as { text?: unknown; tone?: unknown };
    return typeof v.text === "string" && v.text ? { text: v.text, tone: v.tone === "alert" ? "alert" : "info" } : null;
  } catch {
    return null;
  }
}

export type InboxItem = {
  id: string;
  kind: "fix" | "playtest" | "reports" | "staff" | "update";
  title: string;
  sub: string;
  body?: string;
  href: string;
  cta?: string;
  /** For "fix": the report to confirm in place. */
  reportId?: string;
  at?: string;
};
export type Inbox = { action: InboxItem[]; staff: InboxItem[]; updates: InboxItem[]; count: number };
export type ContinueGame = { slug: string; title: string; coverUrl: string | null; coverVideoUrl: string | null; thumbArtId: string | null } | null;

export async function getHud(user: CurrentUser): Promise<{ inbox: Inbox; cont: ContinueGame }> {
  const [visible, mine] = await Promise.all([visibleGames(user.id), myStuff(user.id)]);
  const allowed = [...new Set([...visible.map((g) => g.id), ...mine.games.filter((g) => !g.takenDownAt).map((g) => g.id)])];
  const now = new Date();

  // Team games: where this member is contributor or above (owners included).
  const teamGames = (await Promise.all(mine.games.map(async (g) => (roleAtLeast((await getRole(user.id, { gameId: g.id }))?.role, "CONTRIBUTOR") ? g : null)))).filter((g) => g !== null);

  const [fixes, asks, openReports, updates, last] = await Promise.all([
    db.report.findMany({
      where: { userId: user.id, status: "FIXED", gameId: { in: allowed } },
      select: { id: true, happened: true, fixedIn: { select: { version: true } }, game: { select: { title: true, slug: true } } },
      orderBy: { createdAt: "desc" }, take: 5,
    }),
    db.build.findMany({
      where: { gameId: { in: allowed }, scanStatus: "CLEAN", playtestQuestion: { not: "" }, OR: [{ playtestUntil: null }, { playtestUntil: { gt: now } }], game: { takenDownAt: null } },
      select: { id: true, version: true, playtestQuestion: true, playtestMinutes: true, game: { select: { id: true, title: true, slug: true, releasedBuildId: true } } },
      orderBy: { createdAt: "desc" }, take: 10,
    }),
    teamGames.length ? db.report.groupBy({ by: ["gameId"], where: { gameId: { in: teamGames.map((g) => g.id) }, status: "OPEN" }, _count: true }) : [],
    db.activity.findMany({
      where: {
        actorId: { not: user.id },
        createdAt: { gt: new Date(Date.now() - 14 * 86400_000) },
        OR: [
          { gameId: { in: teamGames.map((g) => g.id) }, kind: { in: ["game.published", "game.review_rejected", "art.approved", "art.rejected", "game.post"] } },
          { gameId: { in: (await db.follow.findMany({ where: { userId: user.id }, select: { gameId: true } })).map((f) => f.gameId).filter((id) => allowed.includes(id)) }, kind: { in: ["game.published", "game.post"] } },
        ],
      },
      include: { actor: { select: { name: true } }, game: { select: { title: true, slug: true } } },
      orderBy: { createdAt: "desc" }, take: 5,
    }),
    db.playSession.findFirst({ where: { userId: user.id, gameId: { in: allowed } }, orderBy: { lastBeatAt: "desc" }, select: { game: { select: { slug: true, title: true, coverUrl: true, coverVideoUrl: true, thumbArtId: true } } } }),
  ]);

  const action: InboxItem[] = [
    ...fixes.map((r) => ({ id: `fix-${r.id}`, kind: "fix" as const, title: "Fix to confirm", sub: `${r.game.title} v${r.fixedIn?.version ?? "?"}`, body: `“${r.happened.slice(0, 90)}” The team says it's fixed.`, href: `/games/${r.game.slug}`, reportId: r.id })),
    ...(await Promise.all(asks.filter((b) => b.game.releasedBuildId !== b.id).map(async (b) =>
      user.isStaff || roleAtLeast((await getRole(user.id, { gameId: b.game.id }))?.role, "TESTER")
        ? { id: `pt-${b.id}`, kind: "playtest" as const, title: "Playtest call", sub: `${b.game.title} v${b.version}${b.playtestMinutes ? ` · ~${b.playtestMinutes} min` : ""}`, body: b.playtestQuestion, href: `/games/${b.game.slug}/play?build=${b.id}`, cta: "Play test build" }
        : null))).filter((x) => x !== null).slice(0, 4),
    ...openReports.map((r) => {
      const g = teamGames.find((x) => x.id === r.gameId)!;
      return { id: `rep-${g.id}`, kind: "reports" as const, title: `${r._count} open report${r._count === 1 ? "" : "s"}`, sub: g.title, body: "Players reported problems with your game.", href: `/games/${g.slug}/reports`, cta: "Open inbox" };
    }),
  ];

  const staff: InboxItem[] = [];
  if (user.isStaff) {
    const [releases, art, quarantined] = await Promise.all([
      db.game.findMany({ where: { pendingBuildId: { not: null } }, select: { title: true } }),
      db.artwork.count({ where: { status: "PENDING" } }),
      db.build.count({ where: { scanStatus: { in: ["QUARANTINED", "ERROR"] } } }),
    ]);
    if (releases.length) staff.push({ id: "st-rel", kind: "staff", title: `${releases.length} release${releases.length === 1 ? "" : "s"} waiting`, sub: releases.map((g) => g.title).slice(0, 3).join(" · "), body: "Needs a human check.", href: "/admin", cta: "Open review desk" });
    if (art) staff.push({ id: "st-art", kind: "staff", title: `${art} artwork upload${art === 1 ? "" : "s"} to review`, sub: "Member art", href: "/admin" });
    if (quarantined) staff.push({ id: "st-q", kind: "staff", title: `${quarantined} build${quarantined === 1 ? "" : "s"} quarantined or failed`, sub: "Scanner", href: "/admin" });
  }

  const upd: InboxItem[] = updates.filter((a) => a.game).map((a) => ({
    id: `act-${a.id}`, kind: "update", title: a.kind === "game.published" ? "Released" : a.kind === "game.review_rejected" ? "Release sent back" : a.kind === "art.approved" ? "Artwork approved" : a.kind === "game.post" ? "New post" : "Artwork rejected",
    sub: a.game!.title, body: `${a.actor.name} ${a.summary}`, href: `/games/${a.game!.slug}${a.kind === "game.post" ? "#news" : ""}`, at: a.createdAt.toISOString(),
  }));

  return { inbox: { action, staff, updates: upd, count: action.length + staff.length }, cont: last?.game ?? null };
}
