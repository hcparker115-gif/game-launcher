"use server";
// Site staff tools: roles, bans, takedowns, featuring, announcement, covers.
// Every action re-checks the caller's staff level on the server.
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getRole } from "@/lib/access";
import { COVER_LIBRARY } from "@/lib/art";
import { roleAtLeast } from "@/lib/domain";
import { requireStaff, requireUser } from "@/lib/session";
import { canBan, canSetRole, effectiveRole, isOwner, ROLE_LABEL } from "@/lib/staff";

export type StaffState = { error?: string; ok?: string } | undefined;

const fail = (error: string): StaffState => ({ error });

// ---------- Roles ----------

class Stale extends Error {}

/**
 * Re-read actor and target inside the transaction and use their *current*
 * effective roles, so a promotion/demotion racing this request can't let a
 * lower rank act on someone who now outranks them.
 */
async function loadPair(tx: Tx, actorId: string, targetId: string) {
  const [a, t] = await Promise.all([tx.user.findUnique({ where: { id: actorId } }), tx.user.findUnique({ where: { id: targetId } })]);
  if (!a || a.bannedAt) throw new Stale("Your account changed. Reload and try again.");
  if (!t) throw new Stale("That member no longer exists.");
  return { actor: { ...a, siteRole: effectiveRole(a) }, target: { ...t, siteRole: effectiveRole(t) } };
}

type Tx = Parameters<Parameters<typeof db.$transaction>[0]>[0];

/** Owners: grant/remove Admin or Mod. Admins: grant/remove Mod. */
export async function setSiteRole(_: StaffState, form: FormData): Promise<StaffState> {
  const me = await requireStaff("ADMIN");
  const targetId = String(form.get("userId") ?? "");
  const raw = String(form.get("role") ?? "");
  const next = raw === "" || raw === "MEMBER" ? null : raw;
  try {
    const msg = await db.$transaction(async (tx) => {
      const { actor, target } = await loadPair(tx, me.id, targetId);
      if (target.bannedAt && next) throw new Stale("Lift their suspension before giving them a staff role.");
      if (!canSetRole(actor, target, next)) {
        throw new Stale(isOwner(actor.siteRole) ? "Owners are set in the server config, not here." : "Only the owner can add or remove admins.");
      }
      if ((target.siteRole ?? null) === next) return "No change.";
      // Conditional write: only if their role is still what we just checked.
      const { count } = await tx.user.updateMany({ where: { id: target.id, siteRole: target.siteRole, bannedAt: target.bannedAt }, data: { siteRole: next } });
      if (!count) throw new Stale("Their role just changed. Reload and try again.");
      const label = next ? ROLE_LABEL[next] : "member";
      await tx.activity.create({
        data: { actorId: actor.id, kind: "staff.role", summary: next ? `made ${target.name} ${label}` : `removed ${target.name}'s ${ROLE_LABEL[target.siteRole ?? ""] ?? "staff"} role` },
      });
      return `${target.name} is now ${next ? `${/^[AEIOU]/i.test(label) ? "an" : "a"} ${label}` : "a regular member"}.`;
    });
    revalidatePath("/admin/members");
    return { ok: msg };
  } catch (e) {
    if (e instanceof Stale) return fail(e.message);
    throw e;
  }
}

// ---------- Bans ----------

export async function banUser(_: StaffState, form: FormData): Promise<StaffState> {
  const me = await requireStaff("MOD");
  const reason = String(form.get("reason") ?? "").trim().slice(0, 300);
  if (!reason) return fail("Add a reason. It goes in the site log.");
  try {
    const name = await db.$transaction(async (tx) => {
      const { actor, target } = await loadPair(tx, me.id, String(form.get("userId") ?? ""));
      if (target.bannedAt) throw new Stale(`${target.name} is already suspended.`);
      if (!canBan(actor, target)) throw new Stale("You can only suspend people below your own staff level.");
      // Banning removes any staff role (no back door) and bumps the session
      // version so every existing sign-in cookie dies, even after an unban.
      const { count } = await tx.user.updateMany({
        where: { id: target.id, bannedAt: null, siteRole: target.siteRole },
        data: { bannedAt: new Date(), banReason: reason, bannedById: actor.id, siteRole: null, sessionVersion: { increment: 1 } },
      });
      if (!count) throw new Stale("Their account just changed. Reload and try again.");
      await tx.session.deleteMany({ where: { userId: target.id } });
      await tx.activity.create({ data: { actorId: actor.id, kind: "staff.ban", summary: `suspended ${target.name}: ${reason}` } });
      return target.name;
    });
    revalidatePath("/admin/members");
    return { ok: `${name} is suspended and signed out.` };
  } catch (e) {
    if (e instanceof Stale) return fail(e.message);
    throw e;
  }
}

/** Admins lift any suspension; mods only ones they set themselves. */
export async function unbanUser(userId: string) {
  const actor = await requireStaff("MOD");
  const target = await db.user.findUniqueOrThrow({ where: { id: userId } });
  if (!target.bannedAt) return;
  const { count } = await db.user.updateMany({
    where: { id: userId, bannedAt: { not: null }, ...(actor.isAdmin ? {} : { bannedById: actor.id }) },
    data: { bannedAt: null, banReason: "", bannedById: null },
  });
  if (!count) throw new Error("Ask an admin to lift a suspension another staff member set.");
  await db.activity.create({ data: { actorId: actor.id, kind: "staff.unban", summary: `lifted ${target.name}'s suspension` } });
  revalidatePath("/admin/members");
}
// ---------- Games ----------

export async function takeDownGame(_: StaffState, form: FormData): Promise<StaffState> {
  const actor = await requireStaff("MOD");
  const game = await db.game.findUnique({ where: { id: String(form.get("gameId") ?? "") } });
  if (!game) return fail("Game not found.");
  const reason = String(form.get("reason") ?? "").trim().slice(0, 300);
  if (!reason) return fail("Add a reason. The game's team will see it.");
  await db.game.update({
    where: { id: game.id },
    data: { takenDownAt: new Date(), takedownReason: reason, status: "DRAFT", featuredAt: null, pendingBuildId: null, reviewRequestedAt: null },
  });
  await db.activity.create({ data: { actorId: actor.id, gameId: game.id, kind: "staff.takedown", summary: `took down ${game.title}: ${reason}` } });
  revalidatePath(`/games/${game.slug}`);
  revalidatePath("/store");
  revalidatePath("/admin/games");
  return { ok: `${game.title} is hidden and downloads are blocked.` };
}

export async function restoreGame(gameId: string) {
  const actor = await requireStaff("MOD");
  const game = await db.game.findUniqueOrThrow({ where: { id: gameId }, include: { builds: { select: { id: true, scanStatus: true, approvedAt: true } } } });
  const release = game.builds.find((b) => b.id === game.releasedBuildId && b.scanStatus === "CLEAN" && b.approvedAt);
  await db.game.update({ where: { id: gameId }, data: { takenDownAt: null, takedownReason: "", status: release ? "PUBLISHED" : "DRAFT" } });
  await db.activity.create({ data: { actorId: actor.id, gameId, kind: "staff.restore", summary: `restored ${game.title}${release ? "" : " (as a draft: no approved clean release)"}` } });
  revalidatePath(`/games/${game.slug}`);
  revalidatePath("/store");
  revalidatePath("/admin/games");
}

/** Admins: pin a game to the top of Discover (or unpin). */
export async function toggleFeatured(gameId: string) {
  const actor = await requireStaff("ADMIN");
  const game = await db.game.findUniqueOrThrow({ where: { id: gameId } });
  if (!game.featuredAt && (game.status !== "PUBLISHED" || game.takenDownAt)) throw new Error("Only live games can be featured.");
  await db.game.update({ where: { id: gameId }, data: { featuredAt: game.featuredAt ? null : new Date() } });
  await db.activity.create({ data: { actorId: actor.id, gameId, kind: "staff.feature", summary: `${game.featuredAt ? "unfeatured" : "featured"} ${game.title}` } });
  revalidatePath("/store");
  revalidatePath("/admin/games");
}

/** The game's admins/owner, or site admins: pick a cover from the Reef art library. */
export async function setGameCover(_: StaffState, form: FormData): Promise<StaffState> {
  const user = await requireUser();
  const game = await db.game.findUnique({ where: { id: String(form.get("gameId") ?? "") } });
  if (!game) return fail("Game not found.");
  const r = await getRole(user.id, { gameId: game.id });
  if (!user.isAdmin && !roleAtLeast(r?.role, "ADMIN")) return fail("Only the game's admins can change its cover.");
  const pick = String(form.get("art") ?? "");
  if (pick !== "" && !COVER_LIBRARY.some((p) => p.id === pick)) return fail("Pick a cover from the list.");
  await db.game.update({ where: { id: game.id }, data: { coverUrl: pick ? `art:${pick}` : null, coverVideoUrl: null } });
  revalidatePath(`/games/${game.slug}`);
  revalidatePath("/store");
  return { ok: "Cover updated." };
}

// ---------- Announcement ----------

export async function setAnnouncement(_: StaffState, form: FormData): Promise<StaffState> {
  const actor = await requireStaff("ADMIN");
  const text = String(form.get("text") ?? "").trim().slice(0, 280);
  const tone = form.get("tone") === "alert" ? "alert" : "info";
  if (!text) {
    await db.siteSetting.deleteMany({ where: { key: "announcement" } });
    await db.activity.create({ data: { actorId: actor.id, kind: "staff.announcement", summary: "cleared the announcement" } });
  } else {
    const value = JSON.stringify({ text, tone });
    await db.siteSetting.upsert({ where: { key: "announcement" }, update: { value, updatedById: actor.id }, create: { key: "announcement", value, updatedById: actor.id } });
    await db.activity.create({ data: { actorId: actor.id, kind: "staff.announcement", summary: `posted: ${text}` } });
  }
  revalidatePath("/", "layout");
  return { ok: text ? "Announcement is live." : "Announcement cleared." };
}
