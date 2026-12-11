"use server";
// Launcher add-ons (Dec 2026): session notes, devlogs & patch notes, device
// confirmations and gameplay-still captions.
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionState } from "@/app/actions";
import { db } from "@/lib/db";
import { canViewGame, getRole } from "@/lib/access";
import { DEVICES } from "@/lib/addons";
import { canEditArt } from "@/lib/artwork";
import { roleAtLeast } from "@/lib/domain";
import { canPlayBuild } from "@/lib/play";
import { requireUser } from "@/lib/session";

const NOTE_MAX = 8000;

// ---------- Session notes ----------

/** Save the member's private note for a game. Called from the player while typing (debounced). */
export async function saveGameNote(gameId: string, body: string): Promise<{ ok: boolean; at?: string; error?: string }> {
  const user = await requireUser();
  if (typeof body !== "string" || body.length > NOTE_MAX) return { ok: false, error: `Notes can be up to ${NOTE_MAX} characters.` };
  const game = await db.game.findUnique({ where: { id: gameId } });
  if (!game || (!user.isStaff && (game.takenDownAt || !(await canViewGame(user.id, game))))) return { ok: false, error: "Game not found" };
  if (!body.trim()) {
    await db.gameNote.deleteMany({ where: { userId: user.id, gameId } });
    return { ok: true, at: new Date().toISOString() };
  }
  const n = await db.gameNote.upsert({ where: { userId_gameId: { userId: user.id, gameId } }, create: { userId: user.id, gameId, body }, update: { body } });
  return { ok: true, at: n.updatedAt.toISOString() };
}

// ---------- Devlogs & patch notes ----------

const PostInput = z.object({
  gameId: z.string().min(1),
  kind: z.enum(["DEVLOG", "PATCH"]),
  title: z.string().trim().min(3, "Give it a title.").max(120),
  body: z.string().trim().min(10, "Write a little more (at least 10 characters).").max(8000),
  buildId: z.string().default(""),
});

async function teamOf(userId: string, gameId: string) {
  return roleAtLeast((await getRole(userId, { gameId }))?.role, "CONTRIBUTOR");
}

export async function createPost(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const p = PostInput.safeParse(Object.fromEntries(form));
  if (!p.success) return { error: p.error.issues[0]?.message ?? "Invalid post" };
  const game = await db.game.findUnique({ where: { id: p.data.gameId } });
  if (!game || game.takenDownAt) return { error: "Game not found" };
  if (!(await teamOf(user.id, game.id))) return { error: "Only the game's team can post here." };
  let buildId: string | null = null;
  if (p.data.kind === "PATCH" && p.data.buildId) {
    const b = await db.build.findFirst({ where: { id: p.data.buildId, gameId: game.id } });
    if (!b) return { error: "That build isn't part of this game." };
    buildId = b.id;
  }
  await db.post.create({ data: { gameId: game.id, authorId: user.id, kind: p.data.kind, title: p.data.title, body: p.data.body, buildId } });
  // Followers see it in their Inbox (only while the game is out to the Pod).
  await db.activity.create({ data: { actorId: user.id, gameId: game.id, kind: "game.post", summary: `posted “${p.data.title}”` } });
  revalidatePath(`/games/${game.slug}`);
  return { ok: "Posted. Followers will see it in their Inbox." };
}

export async function deletePost(postId: string) {
  const user = await requireUser();
  const post = await db.post.findUnique({ where: { id: postId }, include: { game: true } });
  if (!post) return;
  const isAdmin = roleAtLeast((await getRole(user.id, { gameId: post.gameId }))?.role, "ADMIN");
  if (post.authorId !== user.id && !isAdmin && !user.isStaff) return;
  await db.post.delete({ where: { id: post.id } });
  revalidatePath(`/games/${post.game.slug}`);
}

// ---------- Works-on: player confirmations ----------

/** A player who has played this build for a minute or more says whether it works on a device. */
export async function voteDevice(buildId: string, device: string, works: boolean) {
  const user = await requireUser();
  if (!DEVICES.some((d) => d.id === device)) return;
  const build = await canPlayBuild(user, buildId);
  if (!build) return;
  const played = await db.playSession.aggregate({ where: { userId: user.id, buildId }, _sum: { seconds: true } });
  if ((played._sum.seconds ?? 0) < 60) return;
  await db.deviceVote.upsert({
    where: { buildId_userId_device: { buildId, userId: user.id, device } },
    create: { buildId, userId: user.id, device, works },
    update: { works },
  });
  revalidatePath(`/games/${build.game.slug}`);
}

// ---------- Gameplay stills ----------

export async function setStillCaption(artId: string, form: FormData) {
  const caption = String(form.get("caption") ?? "");
  const user = await requireUser();
  const art = await db.artwork.findUnique({ where: { id: artId }, include: { game: true } });
  if (!art?.gameId || !art.kind.startsWith("STILL") || !(await canEditArt(user, { type: "game", gameId: art.gameId }))) return;
  await db.artwork.update({ where: { id: art.id }, data: { caption: caption.trim().slice(0, 140) } });
  revalidatePath(`/games/${art.game!.slug}`);
}
