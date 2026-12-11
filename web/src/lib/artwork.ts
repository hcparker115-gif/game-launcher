import "server-only";
// Custom artwork: processing, storage, permissions and approval.
//
// Safety model: an upload is decoded by sharp (first frame only, pixel cap),
// cropped to the slot's aspect ratio and re-encoded to WebP with all metadata
// dropped. Only those fresh WebP files are kept; the original bytes are thrown
// away, so nothing hidden in the upload (scripts, polyglots, EXIF/GPS) survives.
// Every image is served as image/webp with nosniff from our own route.
import { createHash, randomBytes } from "node:crypto";
import { mkdir, readdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { db } from "@/lib/db";
import { getRole, type Tx } from "@/lib/access";
import { effectiveRole, isSiteAdmin, isStaff } from "@/lib/staff";
import { roleAtLeast } from "@/lib/domain";
import { ART_SPECS, KINDS_FOR, MAX_ART_MB, minHeight, type ArtKind, type CropRect } from "@/lib/artwork-spec";
import { STORAGE_DIR } from "@/lib/storage";

export const ARTWORK_DIR = path.join(STORAGE_DIR, "artwork");

export type ArtTarget = { type: "game"; gameId: string } | { type: "profile"; userId: string };

const ALLOWED_FORMATS = new Set(["jpeg", "png", "webp", "gif", "avif"]);

export class ArtError extends Error {
  constructor(message: string, readonly status = 422) { super(message); }
}

export function artFile(id: string, w: number) {
  // ids are cuids; refuse anything else so a path can never escape the folder.
  if (!/^[a-z0-9]{10,40}$/i.test(id) || !Number.isInteger(w)) throw new Error("bad artwork path");
  return path.join(ARTWORK_DIR, `${id}-${w}.webp`);
}

/**
 * Decode, validate, crop and re-encode. Returns the WebP variants (largest last).
 * `crop` is the uploader's framing from the editor, in the image's own (EXIF-rotated)
 * pixels. Without one we crop around the most detailed part.
 */
export async function processImage(input: Buffer, kind: ArtKind, crop?: CropRect | null) {
  if (input.length > MAX_ART_MB * 1024 * 1024) throw new ArtError(`Images can be up to ${MAX_ART_MB} MB.`);
  const spec = ART_SPECS[kind];
  const opts = { limitInputPixels: 64_000_000, failOn: "error" as const, animated: false };
  let meta: Awaited<ReturnType<ReturnType<typeof sharp>["metadata"]>>;
  try {
    meta = await sharp(input, opts).metadata();
  } catch (e) {
    if (e instanceof Error && /pixel limit/i.test(e.message)) throw new ArtError("That image is far too large (over 64 megapixels).");
    throw new ArtError("That file isn't an image we can read. Use PNG, JPG, WebP, GIF or AVIF.");
  }
  // libvips reports AVIF as HEIF with AV1 compression; other HEIF (HEVC) stays out.
  const isAvif = meta.format === "heif" && meta.compression === "av1";
  if (!isAvif && (!meta.format || !ALLOWED_FORMATS.has(meta.format))) throw new ArtError("Use a PNG, JPG, WebP, GIF or AVIF image.");
  // EXIF rotation swaps the visible width/height.
  const swap = (meta.orientation ?? 1) >= 5;
  const srcW = (swap ? meta.height : meta.width) ?? 0;
  const srcH = (swap ? meta.width : meta.height) ?? 0;
  if (srcW * srcH > 64_000_000) throw new ArtError("That image is far too large (over 64 megapixels).");
  // Largest crop of the right shape that fits inside the image.
  const fitW = Math.min(srcW, Math.floor(srcH * spec.aspect));
  if (fitW < spec.minW) {
    throw new ArtError(`Too small: a ${spec.label.toLowerCase()} needs at least ${spec.minW}×${minHeight(kind)} pixels (${spec.aspectLabel}). Yours is ${srcW}×${srcH}.`);
  }
  const region = crop ? checkCrop(crop, kind, srcW, srcH) : null;
  // Output size: the chosen region (or the whole fit), capped at our top size.
  const cropW = Math.min(spec.widths[spec.widths.length - 1], region ? region.width : fitW);
  const widths = [...new Set([...spec.widths.filter((w) => w < cropW), cropW])];
  const variants: { w: number; data: Buffer }[] = [];
  try {
    for (const w of widths) {
      const h = Math.round(w / spec.aspect);
      // rotate() before extract(): the region is in upright pixels, like the editor shows.
      let img = sharp(input, opts).rotate();
      if (region) img = img.extract(region);
      const data = await img
        .resize(w, h, { fit: "cover", position: sharp.strategy.attention })
        .webp({ quality: 86, effort: 5 })
        .toBuffer();
      variants.push({ w, data });
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    // Pixel-limit hits (decompression bombs) and corrupt/truncated files land here.
    throw new ArtError(/pixel limit/i.test(msg) ? "That image is far too large (over 64 megapixels)." : "That image looks damaged or incomplete. Try exporting it again.");
  }
  // The framing is part of the submission: the same file cropped differently is a new one.
  const hash = createHash("sha256").update(input);
  if (region) hash.update(`|${region.left},${region.top},${region.width},${region.height}`);
  return { variants, width: cropW, height: Math.round(cropW / spec.aspect), sha256: hash.digest("hex") };
}

/** Validate an editor crop against the real image. Snaps it to the slot's exact shape. */
function checkCrop(c: CropRect, kind: ArtKind, srcW: number, srcH: number): CropRect {
  const spec = ART_SPECS[kind];
  const nums = [c.left, c.top, c.width, c.height];
  if (!nums.every((n) => Number.isSafeInteger(n) && n >= 0)) throw new ArtError("That crop doesn't fit the image. Reopen the editor and try again.", 400);
  const width = Math.min(c.width, srcW, Math.floor(srcH * spec.aspect));
  const height = Math.round(width / spec.aspect);
  // Allow a couple of pixels of rounding from the browser, nothing more.
  if (Math.abs(c.width - width) > 2 || Math.abs(c.height - height) > 2 || c.left + width > srcW + 2 || c.top + height > srcH + 2) {
    throw new ArtError("That crop doesn't fit the image. Reopen the editor and try again.", 400);
  }
  if (width < spec.minW) throw new ArtError(`That crop is zoomed in too far: a ${spec.label.toLowerCase()} needs at least ${spec.minW}×${minHeight(kind)} pixels of the image. Zoom out a little.`);
  return { left: Math.min(c.left, srcW - width), top: Math.min(c.top, srcH - height), width, height };
}

/** Ids for new artwork are made here (not by the DB) so files can be staged before the row exists. */
export const newArtId = () => `a${randomBytes(16).toString("hex")}`;

function filesOf(art: { id: string; widths: string }) {
  let widths: number[] = [];
  try { widths = JSON.parse(art.widths); } catch {}
  return widths.map((w) => artFile(art.id, w));
}

/** Write every variant; on any failure remove what was written, then rethrow. */
export async function writeVariants(id: string, variants: { w: number; data: Buffer }[]) {
  await mkdir(ARTWORK_DIR, { recursive: true });
  try {
    for (const v of variants) await writeFile(artFile(id, v.w), v.data, { flag: "wx" });
  } catch (e) {
    await deleteArtFiles({ id, widths: JSON.stringify(variants.map((v) => v.w)) });
    throw e;
  }
}

/** Delete an artwork's files. Failures are logged; the hourly sweep retries them. */
export async function deleteArtFiles(art: { id: string; widths: string }) {
  await Promise.all(filesOf(art).map((f) => rm(f, { force: true }).catch((e) => console.error("[artwork] could not delete", f, e))));
}

let lastSweep = 0;
/**
 * Reconcile the artwork folder with the DB: files whose artwork is not
 * PENDING/APPROVED (rejected, replaced, failed uploads, failed deletes) and
 * older than an hour are removed. Runs at most hourly unless forced.
 */
export async function sweepArtFiles(force = false) {
  if (!force && Date.now() - lastSweep < 3600_000) return;
  lastSweep = Date.now();
  let names: string[];
  try { names = await readdir(ARTWORK_DIR); } catch { return; }
  const byId = new Map<string, string[]>();
  for (const n of names) {
    const m = /^([a-z0-9]{10,40})-\d+\.webp$/i.exec(n);
    if (m) byId.set(m[1], [...(byId.get(m[1]) ?? []), n]);
  }
  const ids = [...byId.keys()];
  const live = new Set<string>();
  for (let i = 0; i < ids.length; i += 500) {
    const rows = await db.artwork.findMany({ where: { id: { in: ids.slice(i, i + 500) }, status: { in: ["PENDING", "APPROVED"] } }, select: { id: true } });
    rows.forEach((r) => live.add(r.id));
  }
  const cutoff = Date.now() - 3600_000;
  for (const [id, files] of byId) {
    if (live.has(id)) continue;
    for (const f of files) {
      const full = path.join(ARTWORK_DIR, f);
      try {
        if ((await stat(full)).mtimeMs < cutoff) await rm(full, { force: true });
      } catch (e) {
        console.error("[artwork] sweep could not delete", full, e);
      }
    }
  }
}

type Actor = { id: string; isAdmin: boolean; isStaff: boolean };

/** Can this user submit / remove artwork for the target? Pass `client` to check inside a transaction. */
export async function canEditArt(user: Actor, target: ArtTarget, client: Tx = db) {
  if (target.type === "profile") return target.userId === user.id;
  const game = await client.game.findUnique({ where: { id: target.gameId }, select: { takenDownAt: true } });
  if (!game) return false;
  if (user.isAdmin) return true;
  if (game.takenDownAt) return false;
  const r = await getRole(user.id, { gameId: target.gameId }, client);
  return roleAtLeast(r?.role, "ADMIN");
}

/** Re-read the user inside a transaction: current ban state and staff role. */
async function freshActor(tx: Tx, userId: string): Promise<Actor> {
  const me = await tx.user.findUnique({ where: { id: userId } });
  if (!me || me.bannedAt) throw new ArtError("Your account changed. Reload and try again.", 403);
  const role = effectiveRole(me);
  return { id: me.id, isStaff: isStaff(role), isAdmin: isSiteAdmin(role) };
}

export function kindAllowed(target: ArtTarget, kind: ArtKind) {
  return (KINDS_FOR[target.type] as readonly string[]).includes(kind);
}

export const targetWhere = (t: ArtTarget) => (t.type === "game" ? { gameId: t.gameId } : { profileUserId: t.userId });
export const targetOf = (a: { gameId: string | null; profileUserId: string | null }): ArtTarget =>
  a.gameId ? { type: "game", gameId: a.gameId } : { type: "profile", userId: a.profileUserId! };

// Game slots: thumbnail, banner, side banner. Profile slots: picture, banner, side banner.
// Gameplay stills have no pointer field: the approved STILL_n row is the live one.
const POINTER: Partial<Record<ArtKind, "thumbArtId" | "bannerArtId" | "sideArtId" | "avatarArtId">> = { THUMBNAIL: "thumbArtId", BANNER: "bannerArtId", SIDEBAR: "sideArtId", AVATAR: "avatarArtId" };

type Files = { id: string; widths: string };

/**
 * Inside a transaction: make a PENDING artwork live, replacing the slot's
 * current art. Returns the replaced rows (their files go after commit), or
 * null if the artwork is no longer PENDING. Throws to roll back.
 */
async function approveInTx(tx: Tx, artId: string, reviewer: Actor): Promise<Files[] | null> {
  const art = await tx.artwork.findUnique({ where: { id: artId } });
  if (!art || art.status !== "PENDING") return null;
  if (art.gameId) {
    const g = await tx.game.findUnique({ where: { id: art.gameId }, select: { takenDownAt: true } });
    if (!g) return null;
    if (g.takenDownAt && !reviewer.isAdmin) throw new ArtError("This game is taken down. Only a site admin can approve its artwork.", 409);
  } else {
    const u = await tx.user.findUnique({ where: { id: art.profileUserId! }, select: { bannedAt: true } });
    if (!u) return null;
    if (u.bannedAt) throw new ArtError("That member is suspended. Lift the suspension before approving their artwork.", 409);
  }
  // Retire the current live art first: at most one APPROVED per slot (DB index).
  const old = await tx.artwork.findMany({ where: { ...targetWhere(targetOf(art)), kind: art.kind, status: "APPROVED" }, select: { id: true, widths: true } });
  await tx.artwork.updateMany({ where: { id: { in: old.map((o) => o.id) }, status: "APPROVED" }, data: { status: "REPLACED" } });
  const { count } = await tx.artwork.updateMany({ where: { id: artId, status: "PENDING" }, data: { status: "APPROVED", reviewedById: reviewer.id, reviewedAt: new Date(), reviewNote: "" } });
  if (!count) throw new ArtError("That image changed while you were reviewing it. Reload and try again.", 409);
  const field = POINTER[art.kind as ArtKind];
  if (!field) { /* still: nothing to point at */ } else if (art.gameId) { if (field !== "avatarArtId") await tx.game.update({ where: { id: art.gameId }, data: { [field]: art.id } }); }
  else if (field !== "thumbArtId") await tx.user.update({ where: { id: art.profileUserId! }, data: { [field]: art.id } });
  return old;
}

/** Staff: put a waiting image live. Rechecks the reviewer's role in the transaction. Returns false if it changed. */
export async function approveArtwork(artId: string, reviewerId: string) {
  const replaced = await db.$transaction(async (tx) => {
    const reviewer = await freshActor(tx, reviewerId);
    if (!reviewer.isStaff) throw new ArtError("Only Reef staff can approve artwork.", 403);
    return approveInTx(tx, artId, reviewer);
  });
  for (const r of replaced ?? []) await deleteArtFiles(r);
  return replaced !== null;
}

/**
 * Store a processed upload. Files are written first under a fresh id, then one
 * transaction re-checks the uploader's rights, retires the slot's previous
 * waiting image and inserts the new row (staff uploads go live in the same
 * transaction). The review queue never sees a row without its files.
 */
export async function submitArtwork(uploaderId: string, target: ArtTarget, kind: ArtKind, processed: Awaited<ReturnType<typeof processImage>>) {
  const id = newArtId();
  const widths = JSON.stringify(processed.variants.map((v) => v.w));
  await writeVariants(id, processed.variants);
  let result: { superseded: Files[]; replaced: Files[] | null; live: boolean };
  try {
    result = await db.$transaction(async (tx) => {
      const actor = await freshActor(tx, uploaderId);
      if (!(await canEditArt(actor, target, tx))) throw new ArtError(target.type === "game" ? "Only the game's admins can change its artwork." : "You can only change your own profile.", 403);
      const where = { ...targetWhere(target), kind };
      if (await tx.artwork.findFirst({ where: { ...where, sha256: processed.sha256, status: "REJECTED" }, select: { id: true } })) {
        throw new ArtError("Staff already sent this exact image back. Upload a different one.", 422);
      }
      // One waiting submission per slot (DB index): the new upload replaces the old one.
      const superseded = await tx.artwork.findMany({ where: { ...where, status: "PENDING" }, select: { id: true, widths: true } });
      await tx.artwork.updateMany({ where: { id: { in: superseded.map((s) => s.id) }, status: "PENDING" }, data: { status: "REPLACED" } });
      await tx.artwork.create({
        data: { id, kind, ...targetWhere(target), uploaderId, widths, width: processed.width, height: processed.height, sha256: processed.sha256 },
      });
      // Staff review the queue; their own uploads go live straight away.
      const replaced = actor.isStaff ? await approveInTx(tx, id, actor) : null;
      return { superseded, replaced, live: replaced !== null };
    });
  } catch (e) {
    await deleteArtFiles({ id, widths });
    throw e;
  }
  for (const f of [...result.superseded, ...(result.replaced ?? [])]) await deleteArtFiles(f);
  return { id, live: result.live };
}

/**
 * Take an artwork down, only if it is still in one of the `expected` states
 * (so a stale reject can't hit art approved in the meantime). Status change and
 * pointer clear commit together. Returns the row, or null if it changed.
 */
export async function removeArtwork(artId: string, expected: ("PENDING" | "APPROVED")[], status: "REMOVED" | "REJECTED", reviewerId: string, note = "") {
  const art = await db.$transaction(async (tx) => {
    const a = await tx.artwork.findUnique({ where: { id: artId } });
    if (!a || !(expected as string[]).includes(a.status)) return null;
    const { count } = await tx.artwork.updateMany({ where: { id: artId, status: a.status }, data: { status, reviewedById: reviewerId, reviewedAt: new Date(), reviewNote: note } });
    if (!count) return null;
    const field = POINTER[a.kind as ArtKind];
    if (!field) { /* still */ } else if (a.gameId) { if (field !== "avatarArtId") await tx.game.updateMany({ where: { id: a.gameId, [field]: a.id }, data: { [field]: null } }); }
    else if (field !== "thumbArtId") await tx.user.updateMany({ where: { id: a.profileUserId!, [field]: a.id }, data: { [field]: null } });
    return a;
  });
  if (art) await deleteArtFiles(art);
  return art;
}
