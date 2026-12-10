// Upload a build. The body is the raw file (streamed to disk, never buffered),
// metadata travels in the query string. Every upload lands in quarantine and is
// queued for the scanner; nothing is downloadable until the verdict is CLEAN.
import { createHash, randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { rm } from "node:fs/promises";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getUser } from "@/lib/session";
import { getRole } from "@/lib/access";
import { roleAtLeast, SCAN_STEPS } from "@/lib/domain";
import { ensureStorage, QUARANTINE_DIR, safeFileName, storageKey } from "@/lib/storage";

const Query = z.object({
  version: z.string().trim().min(1).max(32),
  fileName: z.string().min(1).max(200),
  notes: z.string().max(4000).default(""),
});

export async function PUT(req: NextRequest, ctx: RouteContext<"/api/games/[gameId]/builds">) {
  const user = await getUser(true);
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const { gameId } = await ctx.params;
  const role = await getRole(user.id, { gameId });
  if (!role || !roleAtLeast(role.role, "CONTRIBUTOR")) {
    return NextResponse.json({ error: "Contributors only" }, { status: 403 });
  }

  const parsed = Query.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!parsed.success) return NextResponse.json({ error: "Bad metadata" }, { status: 400 });
  if (!req.body) return NextResponse.json({ error: "Empty body" }, { status: 400 });

  const maxBytes = Number(process.env.MAX_UPLOAD_MB ?? "1024") * 1024 * 1024;
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > maxBytes) return NextResponse.json({ error: "File too large" }, { status: 413 });

  // Aggregate limits so nobody can fill the disk or the scan queue.
  const maxPending = Number(process.env.MAX_PENDING_PER_USER ?? "3");
  const quotaBytes = Number(process.env.USER_QUOTA_MB ?? "5120") * 1024 * 1024;
  const pending = await db.build.count({ where: { uploaderId: user.id, scanStatus: { in: ["QUEUED", "SCANNING"] } } });
  if (pending >= maxPending) return NextResponse.json({ error: `Wait for your ${pending} pending scan(s) to finish` }, { status: 429 });
  const used = await db.build.aggregate({ where: { uploaderId: user.id }, _sum: { sizeBytes: true } });
  if ((used._sum.sizeBytes ?? 0) + declared > quotaBytes) {
    return NextResponse.json({ error: "Storage quota reached; remove old builds first" }, { status: 413 });
  }

  await ensureStorage();
  const id = randomUUID();
  const abs = path.join(QUARANTINE_DIR, `${id}.bin`); // never keep the user's extension on disk
  const hash = createHash("sha256");
  let size = 0;

  const meter = new Transform({
    transform(chunk: Buffer, _enc, cb) {
      size += chunk.length;
      if (size > maxBytes) return cb(new Error("too_large"));
      hash.update(chunk);
      cb(null, chunk);
    },
  });

  try {
    await pipeline(Readable.fromWeb(req.body as import("node:stream/web").ReadableStream), meter, createWriteStream(abs, { flags: "wx" }));
  } catch (e) {
    await rm(abs, { force: true });
    const tooLarge = e instanceof Error && e.message === "too_large";
    return NextResponse.json({ error: tooLarge ? "File too large" : "Upload failed" }, { status: tooLarge ? 413 : 400 });
  }
  if (size === 0) {
    await rm(abs, { force: true });
    return NextResponse.json({ error: "Empty file" }, { status: 400 });
  }

  const sha256 = hash.digest("hex");
  // Same bytes previously quarantined anywhere? Refuse outright.
  const known = await db.build.findFirst({ where: { sha256, scanStatus: "QUARANTINED" } });
  if (known) {
    await rm(abs, { force: true });
    return NextResponse.json({ error: "This file was previously quarantined." }, { status: 422 });
  }

  let build;
  try {
    build = await db.build.create({
      data: {
        gameId,
        version: parsed.data.version,
        notes: parsed.data.notes,
        fileName: safeFileName(parsed.data.fileName),
        sizeBytes: size,
        sha256,
        storagePath: storageKey("quarantine", abs),
        uploaderId: user.id,
        steps: { create: SCAN_STEPS.map((name, order) => ({ name, order })) },
      },
    });
  } catch (e) {
    await rm(abs, { force: true }); // never leave untracked files behind
    throw e;
  }
  await db.activity.create({
    data: { actorId: user.id, gameId, kind: "build.uploaded", summary: `uploaded v${build.version} (scanning)` },
  });

  return NextResponse.json({ buildId: build.id, sha256, scanStatus: build.scanStatus }, { status: 201 });
}
