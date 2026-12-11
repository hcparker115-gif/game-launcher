// The player page (not the sandboxed game) calls this with the member's session:
//   beat     -> playtime (one call every 30s while the tab is visible)
//   save     -> Reef Cloud save keys
//   achieve  -> unlock an achievement the release declared in reef.json
//   score    -> leaderboard entry (kept only if it beats the player's best for that mode)
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { canPlayBuild } from "@/lib/play";
import { putCloudSave, recordBeat } from "@/lib/play-data";
import { getUser } from "@/lib/session";

const Body = z.discriminatedUnion("op", [
  z.object({ op: z.literal("beat"), session: z.string().uuid() }),
  z.object({ op: z.literal("save"), entries: z.record(z.string().max(120), z.string()) }),
  z.object({ op: z.literal("achieve"), key: z.string().max(48) }),
  z.object({ op: z.literal("score"), mode: z.string().regex(/^[a-z0-9][a-z0-9-]{0,31}$/), value: z.number().int().min(0).max(2_000_000_000), label: z.string().max(80).default("") }),
]);

export async function POST(req: NextRequest, ctx: RouteContext<"/api/play/[buildId]">) {
  // Same-origin only: the browser always sends Origin on POST.
  // (Compare hosts: behind the tunnel the server itself sees plain http.)
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  let originHost = "";
  try { originHost = origin ? new URL(origin).host : ""; } catch { /* "null" or garbage */ }
  if (!originHost || originHost !== host) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const { buildId } = await ctx.params;
  const build = await canPlayBuild(user, buildId);
  if (!build) return NextResponse.json({ error: "No access" }, { status: 403 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  const b = parsed.data;
  const isRelease = build.game.releasedBuildId === build.id;

  if (b.op === "beat") {
    await recordBeat(user.id, build, b.session);
    return NextResponse.json({ ok: true });
  }
  if (b.op === "save") {
    const ok = await putCloudSave(user.id, build.gameId, isRelease ? "release" : "test", b.entries);
    return NextResponse.json({ ok }, { status: ok ? 200 : 413 });
  }

  if (b.op === "score") {
    // Boards compare like with like: test builds can change scoring, so only the release counts.
    if (!isRelease) return NextResponse.json({ ok: true, best: false, test: true });
    const where = { gameId: build.gameId, userId: user.id, mode: b.mode };
    // Only-if-higher, in one statement, so two racing submissions can't lower a best.
    const { count } = await db.score.updateMany({ where: { ...where, value: { lt: b.value } }, data: { value: b.value, label: b.label, version: build.version } });
    if (count) return NextResponse.json({ ok: true, best: true });
    const created = await db.score.create({ data: { ...where, value: b.value, label: b.label, version: build.version } }).catch(() => null);
    return NextResponse.json({ ok: true, best: !!created });
  }

  const a = await db.achievement.findUnique({ where: { gameId_key: { gameId: build.gameId, key: b.key } } });
  if (!a) return NextResponse.json({ ok: false }, { status: 404 });
  // "new" only when this call created the row (a duplicate insert fails on the primary key).
  const created = await db.userAchievement.create({ data: { userId: user.id, achievementId: a.id, version: build.version } }).catch(() => null);
  return NextResponse.json(created ? { ok: true, new: true, name: a.name, description: a.description } : { ok: true, new: false });
}
