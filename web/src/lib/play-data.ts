// Data behind browser play: playtime, Reef Cloud saves, achievements, reviews.
import "server-only";
import { z } from "zod";
import { db } from "@/lib/db";
import { openPlayFile } from "@/lib/play";
import { getRole } from "@/lib/access";
import { roleAtLeast } from "@/lib/domain";

// ---------- Playtime ----------

/** Max seconds one heartbeat can add (beats arrive every 30s while the tab is visible). */
const MAX_BEAT = 45;

export async function recordBeat(userId: string, build: { id: string; gameId: string; version: string }, sessionId: string) {
  const now = new Date();
  const s = await db.playSession.findUnique({ where: { id: sessionId } });
  if (!s) {
    await db.playSession.create({ data: { id: sessionId, userId, gameId: build.gameId, buildId: build.id, version: build.version } });
    return;
  }
  if (s.userId !== userId || s.buildId !== build.id) return;
  let add = Math.max(0, Math.min(MAX_BEAT, Math.round((now.getTime() - s.lastBeatAt.getTime()) / 1000)));
  // Two tabs (or devices) at once still count as one stretch of play: only the
  // oldest session that is still beating earns time.
  const other = await db.playSession.findFirst({ where: { userId, id: { not: s.id }, startedAt: { lt: s.startedAt }, lastBeatAt: { gt: new Date(now.getTime() - 45_000) } } });
  if (other) add = 0;
  await db.playSession.update({ where: { id: s.id }, data: { seconds: { increment: add }, lastBeatAt: now } });
}

export async function playSeconds(userId: string, gameId: string) {
  const r = await db.playSession.aggregate({ where: { userId, gameId }, _sum: { seconds: true } });
  return r._sum.seconds ?? 0;
}

export function fmtPlaytime(sec: number) {
  if (sec < 60) return sec ? "under a minute" : "0 min";
  const m = Math.round(sec / 60);
  if (m < 60) return `${m} min`;
  const h = sec / 3600;
  return `${h < 10 ? h.toFixed(1) : Math.round(h)} h`;
}

// ---------- Reef Cloud ----------

export const SAVE_LIMITS = { keys: 64, value: 64 * 1024, total: 256 * 1024 };

/** "release" for the live build, "test" for candidates, so a test build never overwrites real progress. */
export type SaveChannel = "release" | "test";

export async function getCloudSave(userId: string, gameId: string, channel: SaveChannel, client: Pick<typeof db, "cloudSave"> = db): Promise<Record<string, string>> {
  const row = await client.cloudSave.findUnique({ where: { userId_gameId_channel: { userId, gameId, channel } } });
  try {
    const v = JSON.parse(row?.data ?? "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

/** Merge keys into the player's cloud save. Returns false when it would break a limit. */
export async function putCloudSave(userId: string, gameId: string, channel: SaveChannel, entries: Record<string, string>) {
  // Read-merge-write in one transaction so two tabs saving different keys can't drop each other's.
  return db.$transaction(async (tx) => {
    const cur = await getCloudSave(userId, gameId, channel, tx);
    for (const [k, v] of Object.entries(entries)) {
      if (k.length > 120 || v.length > SAVE_LIMITS.value) return false;
      cur[k] = v;
    }
    if (Object.keys(cur).length > SAVE_LIMITS.keys) return false;
    const data = JSON.stringify(cur);
    if (data.length > SAVE_LIMITS.total) return false;
    await tx.cloudSave.upsert({
      where: { userId_gameId_channel: { userId, gameId, channel } },
      create: { userId, gameId, channel, data, bytes: data.length },
      update: { data, bytes: data.length },
    });
    return true;
  });
}

// ---------- Achievements ----------

const Manifest = z.object({
  achievements: z.array(z.object({
    id: z.string().regex(/^[a-z0-9][a-z0-9_-]{0,47}$/),
    name: z.string().min(1).max(60),
    description: z.string().max(200).default(""),
    hidden: z.boolean().default(false),
  })).max(100).default([]),
});

/**
 * Read reef.json from a released build and add any achievements it declares.
 * Only adds and updates (never deletes), so unlocks survive a later build that drops one.
 */
export async function syncAchievements(gameId: string, storagePath: string) {
  const f = await openPlayFile(storagePath, "reef.json").catch(() => null);
  if (!f) return 0;
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const c of f.stream) {
    size += (c as Buffer).length;
    if (size > 256 * 1024) return 0;
    chunks.push(c as Buffer);
  }
  let parsed;
  try { parsed = Manifest.safeParse(JSON.parse(Buffer.concat(chunks).toString("utf8"))); } catch { return 0; }
  if (!parsed.success) return 0;
  const list = parsed.data.achievements;
  await db.$transaction(list.map((a, order) => db.achievement.upsert({
    where: { gameId_key: { gameId, key: a.id } },
    create: { gameId, key: a.id, name: a.name, description: a.description, hidden: a.hidden, order },
    update: { name: a.name, description: a.description, hidden: a.hidden, order },
  })));
  return list.length;
}

/** Achievements with how many players unlocked each (rarity), plus this user's unlocks. */
export async function achievementsFor(gameId: string, userId: string) {
  const [list, players, unlockers, mine] = await Promise.all([
    db.achievement.findMany({ where: { gameId }, orderBy: { order: "asc" }, include: { _count: { select: { unlocks: true } } } }),
    db.playSession.findMany({ where: { gameId }, distinct: ["userId"], select: { userId: true } }),
    db.userAchievement.findMany({ where: { achievement: { gameId } }, distinct: ["userId"], select: { userId: true } }),
    db.userAchievement.findMany({ where: { userId, achievement: { gameId } } }),
  ]);
  const got = new Map(mine.map((u) => [u.achievementId, u.unlockedAt]));
  // Same cohort on both sides: anyone who played or unlocked something.
  const total = Math.max(1, new Set([...players, ...unlockers].map((p) => p.userId)).size);
  return list.map((a) => ({
    id: a.id, key: a.key, name: a.name, description: a.description, hidden: a.hidden,
    unlockedAt: got.get(a.id) ?? null,
    rarity: Math.min(100, Math.round((a._count.unlocks / total) * 100)),
  }));
}

// ---------- Reviews ----------

/** Minutes of browser play needed to review a game you haven't downloaded. */
export const REVIEW_MIN_SECONDS = 5 * 60;

export type ReviewScore = { label: string; tone: "good" | "mixed" | "bad" | "none"; pct: number; count: number };

/** A Steam-style label, tuned for a community where a handful of reviews is normal. */
export function scoreLabel(up: number, count: number): ReviewScore {
  if (!count) return { label: "No reviews yet", tone: "none", pct: 0, count };
  const pct = Math.round((up / count) * 100);
  const big = count >= 10;
  if (pct >= 80) return { label: big && pct >= 95 ? "Overwhelmingly positive" : big ? "Very positive" : "Positive", tone: "good", pct, count };
  if (pct >= 70) return { label: "Mostly positive", tone: "good", pct, count };
  if (pct >= 40) return { label: "Mixed", tone: "mixed", pct, count };
  if (pct >= 20) return { label: "Mostly negative", tone: "bad", pct, count };
  return { label: big ? "Very negative" : "Negative", tone: "bad", pct, count };
}

/** All-time score and the score for the current version (Steam only has "recent"). */
export async function reviewScores(gameId: string, currentVersion: string | null) {
  const rows = await db.review.findMany({ where: { gameId, hiddenAt: null }, select: { recommended: true, version: true } });
  const up = rows.filter((r) => r.recommended).length;
  const cur = currentVersion ? rows.filter((r) => r.version === currentVersion) : [];
  return { all: scoreLabel(up, rows.length), current: scoreLabel(cur.filter((r) => r.recommended).length, cur.length) };
}

/** Scores for many games at once (store cards). */
export async function scoresByGame(gameIds: string[]) {
  const rows = await db.review.groupBy({ by: ["gameId", "recommended"], where: { gameId: { in: gameIds }, hiddenAt: null }, _count: true });
  const m = new Map<string, { up: number; n: number }>();
  for (const r of rows) {
    const e = m.get(r.gameId) ?? { up: 0, n: 0 };
    e.n += r._count;
    if (r.recommended) e.up += r._count;
    m.set(r.gameId, e);
  }
  return new Map([...m].map(([id, e]) => [id, scoreLabel(e.up, e.n)]));
}

/** Play this week per game: seconds from sessions started in the window, and distinct players. */
export async function playtimeByGame(days: number) {
  const since = new Date(Date.now() - days * 86400_000);
  const rows = await db.playSession.findMany({ where: { startedAt: { gte: since } }, select: { gameId: true, userId: true, seconds: true } });
  const m = new Map<string, { seconds: number; players: Set<string> }>();
  for (const r of rows) {
    const e = m.get(r.gameId) ?? { seconds: 0, players: new Set<string>() };
    e.seconds += r.seconds;
    e.players.add(r.userId);
    m.set(r.gameId, e);
  }
  return new Map([...m].map(([id, e]) => [id, { seconds: e.seconds, players: e.players.size }]));
}

/** Can this member review? Not their own team's game, and they must have played or downloaded it. */
export async function reviewEligibility(userId: string, game: { id: string; ownerId: string }) {
  if (game.ownerId === userId) return { ok: false, why: "You can't review your own game." } as const;
  // The team is contributors and up; viewers and testers who got in with a key can review.
  const role = await getRole(userId, { gameId: game.id });
  if (roleAtLeast(role?.role, "CONTRIBUTOR")) return { ok: false, why: "Team members can't review their own game." } as const;
  const secs = await playSeconds(userId, game.id);
  // Stamp the version the member actually played or downloaded most recently.
  const [lastPlay, lastDownload] = await Promise.all([
    db.playSession.findFirst({ where: { userId, gameId: game.id }, orderBy: { lastBeatAt: "desc" }, select: { version: true, lastBeatAt: true } }),
    db.download.findFirst({ where: { userId, build: { gameId: game.id } }, orderBy: { createdAt: "desc" }, select: { createdAt: true, build: { select: { version: true } } } }),
  ]);
  const version = lastDownload && (!lastPlay || lastDownload.createdAt > lastPlay.lastBeatAt) ? lastDownload.build.version : lastPlay?.version ?? "";
  if (secs >= REVIEW_MIN_SECONDS || lastDownload) return { ok: true, secs, version } as const;
  return { ok: false, why: `Play for ${Math.ceil((REVIEW_MIN_SECONDS - secs) / 60)} more minute(s) or download it to leave a review.` } as const;
}


/** Extras for game cards: review score and whether the release plays in the browser. */
export async function cardExtras(games: { id: string; releasedBuildId: string | null }[]) {
  const { ensurePreflight, isPlayable } = await import("@/lib/play");
  const [scores, builds] = await Promise.all([
    scoresByGame(games.map((g) => g.id)),
    db.build.findMany({ where: { id: { in: games.map((g) => g.releasedBuildId).filter(Boolean) as string[] }, scanStatus: "CLEAN" }, select: { id: true, gameId: true, storagePath: true, preflight: true, scanStatus: true } }),
  ]);
  const playable = new Set<string>();
  await Promise.all(builds.map(async (b) => { if ((await isPlayable(b.storagePath)) && (await ensurePreflight(b))?.ok !== false) playable.add(b.gameId); }));
  // A label from one or two peers says more than it knows: cards wait for three reviews.
  for (const [id, sc] of scores) if (sc.count < 3) scores.delete(id);
  return { scores, playable };
}
