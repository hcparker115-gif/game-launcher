// Upload custom artwork. Body = the raw image file; kind and target go in the
// query string (?kind=BANNER&target=game:<id> | target=me, optional
// crop=left,top,width,height from the editor). The image is
// re-encoded (see lib/artwork.ts) and waits for a mod/admin unless the uploader
// is staff.
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getUser } from "@/lib/session";
import { ART_KINDS, ART_SPECS, MAX_ART_MB, type ArtKind, type CropRect } from "@/lib/artwork-spec";
import { ArtError, canEditArt, kindAllowed, processImage, submitArtwork, sweepArtFiles, type ArtTarget } from "@/lib/artwork";

/** Stored submissions per member per day (replaced ones still count). */
const DAILY_LIMIT = 20;
/** Upload attempts per member per day, including ones that fail to decode. */
const ATTEMPT_LIMIT = 40;
/** Images decoded at once: per member, and across the whole site. */
const PER_USER_CONCURRENCY = 1;
const GLOBAL_CONCURRENCY = 3;

// Single server process, so in-memory bookkeeping is atomic (no await between check and reserve).
const attempts = new Map<string, number[]>();
const inFlight = new Map<string, number>();
let globalInFlight = 0;

function reserve(userId: string): string | null {
  const now = Date.now();
  const recent = (attempts.get(userId) ?? []).filter((t) => t > now - 24 * 3600_000);
  if (recent.length >= ATTEMPT_LIMIT) return `That's a lot of uploads today. Try again tomorrow.`;
  if ((inFlight.get(userId) ?? 0) >= PER_USER_CONCURRENCY) return "Wait for your other upload to finish.";
  if (globalInFlight >= GLOBAL_CONCURRENCY) return "The Reef is busy processing images. Try again in a moment.";
  recent.push(now);
  attempts.set(userId, recent);
  inFlight.set(userId, (inFlight.get(userId) ?? 0) + 1);
  globalInFlight++;
  return null;
}

function release(userId: string) {
  const n = (inFlight.get(userId) ?? 1) - 1;
  if (n <= 0) inFlight.delete(userId);
  else inFlight.set(userId, n);
  globalInFlight = Math.max(0, globalInFlight - 1);
}

async function readCapped(req: NextRequest, max: number) {
  if (!req.body) return null;
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) {
      await reader.cancel().catch(() => {});
      throw new ArtError(`Images can be up to ${MAX_ART_MB} MB.`, 413);
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

export async function PUT(req: NextRequest) {
  const user = await getUser(true);
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const kind = req.nextUrl.searchParams.get("kind") as ArtKind;
  if (!ART_KINDS.includes(kind)) return NextResponse.json({ error: "Unknown artwork type" }, { status: 400 });
  const rawTarget = req.nextUrl.searchParams.get("target") ?? "";
  let target: ArtTarget;
  if (rawTarget === "me") target = { type: "profile", userId: user.id };
  else if (/^game:[a-z0-9]{10,40}$/i.test(rawTarget)) target = { type: "game", gameId: rawTarget.slice(5) };
  else return NextResponse.json({ error: "Unknown target" }, { status: 400 });

  const rawCrop = req.nextUrl.searchParams.get("crop");
  let crop: CropRect | null = null;
  if (rawCrop !== null) {
    const m = /^(\d{1,6}),(\d{1,6}),(\d{1,6}),(\d{1,6})$/.exec(rawCrop);
    if (!m) return NextResponse.json({ error: "Bad crop" }, { status: 400 });
    const [left, top, width, height] = m.slice(1).map(Number);
    crop = { left, top, width, height };
  }

  if (!kindAllowed(target, kind)) return NextResponse.json({ error: `Profiles can't have a ${ART_SPECS[kind].label.toLowerCase()}` }, { status: 400 });
  // Early check for a friendly error; it is repeated inside the save transaction.
  if (!(await canEditArt(user, target))) return NextResponse.json({ error: "Only the game's admins can change its artwork" }, { status: 403 });

  const since = new Date(Date.now() - 24 * 3600_000);
  if ((await db.artwork.count({ where: { uploaderId: user.id, createdAt: { gte: since } } })) >= DAILY_LIMIT) {
    return NextResponse.json({ error: `That's ${DAILY_LIMIT} uploads today. Try again tomorrow.` }, { status: 429 });
  }
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > MAX_ART_MB * 1024 * 1024) return NextResponse.json({ error: `Images can be up to ${MAX_ART_MB} MB.` }, { status: 413 });

  const busy = reserve(user.id);
  if (busy) return NextResponse.json({ error: busy }, { status: 429 });
  let saved: { id: string; live: boolean };
  try {
    const body = await readCapped(req, MAX_ART_MB * 1024 * 1024);
    if (!body?.length) return NextResponse.json({ error: "Empty file" }, { status: 400 });
    const processed = await processImage(body, kind, crop);
    saved = await submitArtwork(user.id, target, kind, processed);
  } catch (e) {
    if (e instanceof ArtError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  } finally {
    release(user.id);
  }

  const label = ART_SPECS[kind].label.toLowerCase();
  const game = target.type === "game" ? await db.game.findUnique({ where: { id: target.gameId }, select: { title: true } }) : null;
  const what = game ? `a new ${label} for ${game.title}` : kind === "AVATAR" ? "a new profile picture" : `a new profile ${label}`;
  await db.activity.create({
    data: { actorId: user.id, gameId: target.type === "game" ? target.gameId : null, kind: saved.live ? "art.approved" : "art.submitted", summary: saved.live ? `put up ${what}` : `sent ${what} for approval` },
  });
  void sweepArtFiles().catch((e) => console.error("[artwork] sweep failed", e));

  return NextResponse.json({ id: saved.id, status: saved.live ? "APPROVED" : "PENDING" }, { status: 201 });
}
