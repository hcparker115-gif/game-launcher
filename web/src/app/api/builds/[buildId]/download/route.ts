import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getUser } from "@/lib/session";
import { canViewGame, getRole, reserveDownload } from "@/lib/access";
import { roleAtLeast } from "@/lib/domain";
import { resolveStored } from "@/lib/storage";

type Ctx = RouteContext<"/api/builds/[buildId]/download">;

/** Shared authorization. Returns the build or an error response. */
async function authorize(ctx: Ctx) {
  const user = await getUser();
  if (!user) return { error: NextResponse.json({ error: "Sign in required" }, { status: 401 }) };

  const { buildId } = await ctx.params;
  const build = await db.build.findUnique({ where: { id: buildId }, include: { game: true } });
  if (!build) return { error: NextResponse.json({ error: "Not found" }, { status: 404 }) };

  // Hard rule: only scanned-clean files ever leave the server.
  if (build.scanStatus !== "CLEAN") {
    return { error: NextResponse.json({ error: `Build is ${build.scanStatus.toLowerCase()}` }, { status: 423 }) };
  }
  // A game staff took down can't be downloaded by anyone but staff.
  if (build.game.takenDownAt && !user.isStaff) return { error: NextResponse.json({ error: "This game was taken down by staff" }, { status: 403 }) };
  // Staff can fetch any Clean build so they can test it before approving.
  if (!user.isStaff && !(await canViewGame(user.id, build.game))) return { error: NextResponse.json({ error: "No access" }, { status: 403 }) };

  const role = await getRole(user.id, { gameId: build.gameId });
  // Players get exactly the build a site admin approved. Candidates are testers-only,
  // so a contributor can't swap the public download by uploading.
  // A release only counts once staff approval is on record (no legacy back door).
  const isRelease = build.game.status === "PUBLISHED" && build.game.releasedBuildId === build.id && !!build.approvedAt;
  if (!isRelease && !user.isStaff && !roleAtLeast(role?.role, "TESTER")) {
    return { error: NextResponse.json({ error: "Testers only" }, { status: 403 }) };
  }
  return { user, build, keyId: role?.keyId ?? null };
}

export async function HEAD(_req: Request, ctx: Ctx) {
  const a = await authorize(ctx);
  if (a.error) return new Response(null, { status: a.error.status });
  return new Response(null, { headers: { "Content-Type": "application/octet-stream", "X-Scan-Sha256": a.build.sha256 } });
}

export async function GET(_req: Request, ctx: Ctx) {
  const a = await authorize(ctx);
  if (a.error) return a.error;
  const { user, build, keyId } = a;

  const abs = resolveStored(build.storagePath);
  const info = await stat(abs);
  if (!(await reserveDownload(user.id, build.id, keyId))) {
    return NextResponse.json({ error: "Daily download limit for your key reached" }, { status: 429 });
  }

  return new Response(Readable.toWeb(createReadStream(abs)) as ReadableStream, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Length": String(info.size),
      "Content-Disposition": `attachment; filename="${build.fileName.replace(/"/g, "")}"`,
      "X-Content-Type-Options": "nosniff",
      "X-Scan-Sha256": build.sha256,
    },
  });
}
