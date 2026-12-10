"use server";
// Review and removal of custom artwork. Uploads go through /api/artwork.
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireStaff, requireUser } from "@/lib/session";
import { approveArtwork, ArtError, canEditArt, removeArtwork, targetOf } from "@/lib/artwork";
import { ART_SPECS, type ArtKind } from "@/lib/artwork-spec";

async function describe(art: { kind: string; gameId: string | null; profileUserId: string | null }) {
  const label = ART_SPECS[art.kind as ArtKind]?.label.toLowerCase() ?? "artwork";
  if (art.gameId) {
    const g = await db.game.findUnique({ where: { id: art.gameId }, select: { title: true, slug: true } });
    return { text: `the ${label} for ${g?.title ?? "a game"}`, path: g ? `/games/${g.slug}` : null };
  }
  const u = await db.user.findUnique({ where: { id: art.profileUserId! }, select: { name: true } });
  return { text: `${u?.name ?? "a member"}'s profile ${label}`, path: `/members/${art.profileUserId}` };
}

function refresh(path: string | null) {
  revalidatePath("/admin");
  revalidatePath("/store");
  if (path) revalidatePath(path);
}

/** Mods and up: put a waiting image live. */
export async function approveArt(artId: string) {
  const user = await requireStaff("MOD");
  const art = await db.artwork.findUnique({ where: { id: artId } });
  if (!art) return;
  let ok: boolean;
  try {
    ok = await approveArtwork(artId, user.id);
  } catch (e) {
    throw e instanceof ArtError ? new Error(e.message) : e;
  }
  if (!ok) throw new Error("That image changed while you were reviewing it. Reload the review desk.");
  const d = await describe(art);
  await db.activity.create({ data: { actorId: user.id, gameId: art.gameId, kind: "art.approved", summary: `approved ${d.text}` } });
  refresh(d.path);
}

/** Mods and up: send a waiting image back with a reason the uploader sees. */
export async function rejectArt(artId: string, form: FormData) {
  const user = await requireStaff("MOD");
  const note = String(form.get("note") ?? "").trim().slice(0, 300) || "Not approved.";
  const art = await db.artwork.findUnique({ where: { id: artId } });
  if (!art || art.status !== "PENDING") throw new Error("That image changed while you were reviewing it. Reload the review desk.");
  if (!(await removeArtwork(artId, ["PENDING"], "REJECTED", user.id, note))) throw new Error("That image changed while you were reviewing it. Reload the review desk.");
  const d = await describe(art);
  await db.activity.create({ data: { actorId: user.id, gameId: art.gameId, kind: "art.rejected", summary: `sent back ${d.text}: ${note}` } });
  refresh(d.path);
}

/**
 * Take down live or waiting art. The game's admins / the profile's owner can

 * remove their own; staff (mods and up) can remove anyone's. `expected` is the
 * state the button was showing (waiting or live), so a stale click is a no-op.
 */
export async function removeArt(artId: string, expected: "PENDING" | "APPROVED") {
  if (expected !== "PENDING" && expected !== "APPROVED") return;
  const user = await requireUser({ fresh: true });
  const art = await db.artwork.findUnique({ where: { id: artId } });
  if (!art) return;
  const own = await canEditArt(user, targetOf(art));
  if (!own && !user.isStaff) throw new Error("You can't remove that image.");
  if (!(await removeArtwork(artId, [expected], "REMOVED", user.id, own ? "" : "Removed by Reef staff"))) return;
  const d = await describe(art);
  await db.activity.create({
    data: { actorId: user.id, gameId: art.gameId, kind: own ? "art.removed" : "staff.art_removed", summary: `removed ${d.text}` },
  });
  refresh(d.path);
}
