"use server";
// Reviews, helpful votes, developer replies, follows and leaderboard moderation.
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionState } from "@/app/actions";
import { db } from "@/lib/db";
import { canViewGame, getRole } from "@/lib/access";
import { roleAtLeast } from "@/lib/domain";
import { reviewEligibility } from "@/lib/play-data";
import { requireStaff, requireUser } from "@/lib/session";

async function viewableGame(userId: string, isStaff: boolean, gameId: string) {
  const game = await db.game.findUnique({ where: { id: gameId }, include: { builds: { select: { id: true, version: true } } } });
  if (!game || game.takenDownAt) return null;
  if (!isStaff && !(await canViewGame(userId, game))) return null;
  return game;
}

const ReviewInput = z.object({
  gameId: z.string().min(1),
  recommended: z.enum(["yes", "no"]),
  body: z.string().trim().min(20, "Say a little more (at least 20 characters).").max(4000),
});

export async function saveReview(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const p = ReviewInput.safeParse(Object.fromEntries(form));
  if (!p.success) return { error: p.error.issues[0]?.message ?? "Invalid review" };
  const game = await viewableGame(user.id, user.isStaff, p.data.gameId);
  if (!game || game.status !== "PUBLISHED") return { error: "That game isn't open for reviews." };
  const elig = await reviewEligibility(user.id, game);
  if (!elig.ok) return { error: elig.why };
  const data = { recommended: p.data.recommended === "yes", body: p.data.body, version: elig.version, playSeconds: elig.secs };
  const existing = await db.review.findUnique({ where: { gameId_userId: { gameId: game.id, userId: user.id } } });
  if (existing?.hiddenAt) return { error: "Staff hid your review. Ask a mod if you think that was a mistake." };
  await db.review.upsert({
    where: { gameId_userId: { gameId: game.id, userId: user.id } },
    create: { gameId: game.id, userId: user.id, ...data },
    update: data,
  });
  if (!existing) await db.activity.create({ data: { actorId: user.id, gameId: game.id, kind: "review.created", summary: `${data.recommended ? "recommended" : "didn't recommend"} ${game.title}` } });
  revalidatePath(`/games/${game.slug}`);
  return { ok: existing ? "Review updated." : "Review posted. Thanks!" };
}

export async function deleteReview(reviewId: string) {
  const user = await requireUser();
  const r = await db.review.findUniqueOrThrow({ where: { id: reviewId }, include: { game: true } });
  if (r.userId !== user.id) throw new Error("Not your review");
  // Deleting would clear the hide and let the same review be posted again.
  if (r.hiddenAt) throw new Error("Staff hid this review, so it can't be deleted. Ask a mod.");
  await db.review.delete({ where: { id: r.id } });
  revalidatePath(`/games/${r.game.slug}`);
}

export async function toggleHelpful(reviewId: string) {
  const user = await requireUser();
  const r = await db.review.findUniqueOrThrow({ where: { id: reviewId }, include: { game: true } });
  if (r.userId === user.id) return;
  if (!(await viewableGame(user.id, user.isStaff, r.gameId))) return;
  const key = { reviewId_userId: { reviewId, userId: user.id } };
  const had = await db.reviewVote.findUnique({ where: key });
  await db.$transaction(had
    ? [db.reviewVote.delete({ where: key }), db.review.update({ where: { id: reviewId }, data: { helpful: { decrement: 1 } } })]
    : [db.reviewVote.create({ data: { reviewId, userId: user.id } }), db.review.update({ where: { id: reviewId }, data: { helpful: { increment: 1 } } })]);
  revalidatePath(`/games/${r.game.slug}`);
}

/** Official developer response: game admins and the owner. Empty text removes it. */
export async function replyToReview(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const reviewId = String(form.get("reviewId") ?? "");
  const text = String(form.get("reply") ?? "").trim().slice(0, 2000);
  const r = await db.review.findUnique({ where: { id: reviewId }, include: { game: true } });
  if (!r) return { error: "Review not found" };
  const role = await getRole(user.id, { gameId: r.gameId });
  if (!roleAtLeast(role?.role, "ADMIN")) return { error: "Only the game's admins can respond." };
  await db.review.update({ where: { id: r.id }, data: text ? { devReply: text, devReplyById: user.id, devReplyAt: new Date() } : { devReply: "", devReplyById: null, devReplyAt: null } });
  revalidatePath(`/games/${r.game.slug}`);
  return { ok: text ? "Response posted." : "Response removed." };
}

/** Staff: hide or restore a review (spam, harassment, review bombing). */
export async function setReviewHidden(reviewId: string, hidden: boolean) {
  const user = await requireStaff("MOD");
  const r = await db.review.update({ where: { id: reviewId }, data: hidden ? { hiddenAt: new Date(), hiddenById: user.id } : { hiddenAt: null, hiddenById: null }, include: { game: true } });
  await db.activity.create({ data: { actorId: user.id, gameId: r.gameId, kind: hidden ? "review.hidden" : "review.restored", summary: `${hidden ? "hid" : "restored"} a review of ${r.game.title}` } });
  revalidatePath(`/games/${r.game.slug}`);
}

export async function toggleFollow(gameId: string) {
  const user = await requireUser();
  const game = await viewableGame(user.id, user.isStaff, gameId);
  if (!game) return;
  const key = { userId_gameId: { userId: user.id, gameId } };
  if (await db.follow.findUnique({ where: key })) await db.follow.delete({ where: key });
  else await db.follow.create({ data: { userId: user.id, gameId } });
  revalidatePath(`/games/${game.slug}`);
  revalidatePath("/library");
}

/** Staff or the game's admins: remove a leaderboard entry (cheated or broken score). */
export async function removeScore(scoreId: string) {
  const user = await requireUser();
  const s = await db.score.findUniqueOrThrow({ where: { id: scoreId }, include: { game: true } });
  const role = await getRole(user.id, { gameId: s.gameId });
  if (!user.isStaff && !roleAtLeast(role?.role, "ADMIN")) throw new Error("Not allowed");
  await db.score.delete({ where: { id: s.id } });
  await db.activity.create({ data: { actorId: user.id, gameId: s.gameId, kind: "score.removed", summary: `removed a ${s.mode} leaderboard entry from ${s.game.title}` } });
  revalidatePath(`/games/${s.game.slug}`);
}

/** Members choose whether others see their playtime, achievements and review count. */
export async function setPlayActivityVisible(show: boolean) {
  const user = await requireUser();
  await db.user.update({ where: { id: user.id }, data: { showPlayActivity: show } });
  revalidatePath(`/members/${user.id}`);
}
