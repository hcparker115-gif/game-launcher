"use server";
// All mutations. Every action re-checks the session and the caller's role.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { signIn, signOut } from "@/auth";
import { db } from "@/lib/db";
import { requireStaff, requireUser } from "@/lib/session";
import { createKey, getRole, KeyError, previewKey, redeemKey } from "@/lib/access";
import { KEY_ROLES, roleAtLeast, slugify } from "@/lib/domain";
import { syncAchievements } from "@/lib/play-data";

export async function signOutAction() {
  await signOut({ redirectTo: "/signin" });
}

export async function devSignIn(form: FormData) {
  await signIn("dev", { userId: String(form.get("userId") ?? ""), redirectTo: "/store" });
}

export async function discordSignIn() {
  // Without app credentials Discord just shows a raw "client_id is not snowflake" error.
  if (!process.env.AUTH_DISCORD_ID || !process.env.AUTH_DISCORD_SECRET || !process.env.POD_GUILD_ID) {
    redirect("/denied?reason=no_discord_app");
  }
  await signIn("discord", { redirectTo: "/store" });
}

export type ActionState ={ error?: string; ok?: string; code?: string } | undefined;

const list = (s: string) =>
  JSON.stringify(
    s.split(",").map((x) => x.trim()).filter(Boolean).slice(0, 12),
  );

async function uniqueSlug(base: string, exists: (s: string) => Promise<boolean>) {
  const root = slugify(base) || "untitled";
  let slug = root;
  for (let i = 2; await exists(slug); i++) slug = `${root}-${i}`;
  return slug;
}

// ---------- Games ----------

const GameInput = z.object({
  title: z.string().trim().min(2).max(80),
  tagline: z.string().trim().max(140).default(""),
  description: z.string().trim().max(10_000).default(""),
  aiTools: z.string().max(400).default(""),
  tags: z.string().max(400).default(""),
  repoUrl: z.union([z.literal(""), z.string().url().startsWith("https://")]).default(""),
  visibility: z.enum(["POD", "KEY"]).default("POD"),
  projectId: z.string().optional(),
});

export async function createGame(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const p = GameInput.safeParse(Object.fromEntries(form));
  if (!p.success) return { error: p.error.issues[0]?.message ?? "Invalid input" };
  const d = p.data;
  if (d.projectId) {
    const r = await getRole(user.id, { projectId: d.projectId });
    if (!roleAtLeast(r?.role, "CONTRIBUTOR")) return { error: "You can't add games to that project" };
  }
  const slug = await uniqueSlug(d.title, async (s) => !!(await db.game.findUnique({ where: { slug: s } })));
  const game = await db.game.create({
    data: {
      slug, title: d.title, tagline: d.tagline, description: d.description,
      aiTools: list(d.aiTools), tags: list(d.tags),
      repoUrl: d.repoUrl || null,
      visibility: d.visibility, ownerId: user.id, projectId: d.projectId || null,
    },
  });
  await db.activity.create({ data: { actorId: user.id, gameId: game.id, projectId: game.projectId, kind: "game.created", summary: `created ${game.title}` } });
  redirect(`/upload/${game.slug}`);
}

/** Make an approved, Clean build the live release. Callers check permissions. */
async function releaseBuild(actorId: string, gameId: string, buildId: string, approve: boolean) {
  const now = new Date();
  const [, game] = await db.$transaction([
    db.build.update({ where: { id: buildId }, data: approve ? { approvedAt: now, approvedById: actorId } : {} }),
    db.game.update({
      where: { id: gameId },
      data: { status: "PUBLISHED", releasedBuildId: buildId, pendingBuildId: null, reviewRequestedAt: null, reviewNote: "" },
      include: { builds: { where: { id: buildId }, select: { version: true } } },
    }),
  ]);
  await db.activity.create({ data: { actorId, gameId, kind: "game.published", summary: `released v${game.builds[0]?.version} of ${game.title}` } });
  // The release's reef.json defines achievements; import them now, not on someone's first play.
  const released = await db.build.findUnique({ where: { id: buildId }, select: { storagePath: true } });
  if (released) await syncAchievements(gameId, released.storagePath).catch(() => 0);
  revalidatePath(`/games/${game.slug}`);
  revalidatePath("/store");
  revalidatePath("/admin");
}

async function checkReleasable(gameId: string, buildId: string) {
  const build = await db.build.findFirst({ where: { id: buildId, gameId } });
  if (!build) return { error: "That build doesn't belong to this game" } as const;
  if (build.scanStatus !== "CLEAN") return { error: "Only a build that passed every scan can be released" } as const;
  const quarantined = await db.build.findFirst({ where: { gameId, scanStatus: "QUARANTINED" } });
  if (quarantined) return { error: "Remove quarantined builds first" } as const;
  return { build } as const;
}

// Returns an error message instead of throwing: production masks thrown messages.
/**
 * Release one exact, Clean build. Game admins/owners can only *request* it:
 * a site admin must manually approve every build before players can download it.
 * Site admins release directly, and re-releasing an already-approved build
 * (e.g. rolling back) needs no second review.
 */
export async function publishGame(gameId: string, buildId: string, rollbackReason?: string): Promise<{ error?: string; pendingReview?: boolean }> {
  const user = await requireUser({ fresh: true });
  const r = await getRole(user.id, { gameId });
  if (!user.isStaff && !roleAtLeast(r?.role, "ADMIN")) return { error: "Only admins can publish" };
  const takenDown = await db.game.findUnique({ where: { id: gameId }, select: { takenDownAt: true, takedownReason: true } });
  if (takenDown?.takenDownAt && !user.isStaff) return { error: `Staff took this game down${takenDown.takedownReason ? `: ${takenDown.takedownReason}` : ""}. Ask a mod to restore it.` };
  const check = await checkReleasable(gameId, buildId);
  if ("error" in check) return { error: check.error };
  // Going back to an older build: record why, so followers see it in their feed.
  const reason = String(rollbackReason ?? "").trim().slice(0, 300);
  if (reason) await db.build.update({ where: { id: buildId }, data: { releaseReason: reason } });
  // Staff (mods and up) are the reviewers, so their releases count as approval.
  if (user.isStaff || check.build.approvedAt) {
    await releaseBuild(user.id, gameId, buildId, user.isStaff && !check.build.approvedAt);
    return {};
  }
  const game = await db.game.update({ where: { id: gameId }, data: { pendingBuildId: buildId, reviewRequestedAt: new Date(), reviewNote: "" } });
  await db.activity.create({ data: { actorId: user.id, gameId, kind: "game.review_requested", summary: `asked to release v${check.build.version} of ${game.title}` } });
  revalidatePath(`/games/${game.slug}`);
  revalidatePath("/admin");
  return { pendingReview: true };
}

/**
 * Staff (mods and up): approve a pending release request. `buildId` is the build
 * the reviewer was looking at; if the request changed since, nothing happens.
 */
export async function approveRelease(gameId: string, buildId: string) {
  const user = await requireStaff("MOD");
  const game = await db.game.findUniqueOrThrow({ where: { id: gameId } });
  if (game.pendingBuildId !== buildId) throw new Error("This request changed while you were reviewing it. Reload the review desk.");
  const check = await checkReleasable(gameId, buildId);
  if ("error" in check) {
    await db.game.updateMany({ where: { id: gameId, pendingBuildId: buildId }, data: { pendingBuildId: null, reviewRequestedAt: null, reviewNote: check.error ?? "" } });
    revalidatePath("/admin");
    return;
  }
  // Claim the request atomically so a swapped or double-approved request can't slip through.
  const { count } = await db.game.updateMany({ where: { id: gameId, pendingBuildId: buildId, takenDownAt: null }, data: { pendingBuildId: null } });
  if (!count) throw new Error("This request changed while you were reviewing it. Reload the review desk.");
  await releaseBuild(user.id, gameId, buildId, true);
}

/** Staff (mods and up): send a release request back with a reason. */
export async function rejectRelease(gameId: string, buildId: string, formData: FormData) {
  const user = await requireStaff("MOD");
  const note = String(formData.get("note") ?? "").trim().slice(0, 500) || "Not approved.";
  const game = await db.game.findUniqueOrThrow({ where: { id: gameId }, include: { builds: { where: { id: buildId }, select: { version: true } } } });
  const { count } = await db.game.updateMany({ where: { id: gameId, pendingBuildId: buildId }, data: { pendingBuildId: null, reviewRequestedAt: null, reviewNote: note } });
  if (!count) throw new Error("This request changed while you were reviewing it. Reload the review desk.");
  await db.activity.create({ data: { actorId: user.id, gameId, kind: "game.review_rejected", summary: `sent back v${game.builds[0]?.version} of ${game.title}: ${note}` } });
  revalidatePath(`/games/${game.slug}`);
  revalidatePath("/admin");
}
export async function deleteBuild(buildId: string) {
  const user = await requireUser();
  const b = await db.build.findUniqueOrThrow({ where: { id: buildId }, include: { game: true } });
  const r = await getRole(user.id, { gameId: b.gameId });
  if (!roleAtLeast(r?.role, "ADMIN")) throw new Error("Admins only");
  const { rm } = await import("node:fs/promises");
  const { resolveStored } = await import("@/lib/storage");
  await rm(resolveStored(b.storagePath), { force: true });
  await db.build.delete({ where: { id: buildId } });
  if (b.game.pendingBuildId === b.id) {
    await db.game.update({ where: { id: b.gameId }, data: { pendingBuildId: null, reviewRequestedAt: null } });
  }
  if (b.game.releasedBuildId === b.id) {
    // Deleting the live release unpublishes the game until an admin promotes another build.
    await db.game.update({ where: { id: b.gameId }, data: { releasedBuildId: null, status: "DRAFT" } });
  } else if (b.game.status === "QUARANTINED" && !(await db.build.findFirst({ where: { gameId: b.gameId, scanStatus: "QUARANTINED" } }))) {
    // Lift a quarantine once no quarantined builds remain; an admin re-releases manually.
    await db.game.update({ where: { id: b.gameId }, data: { status: "DRAFT" } });
  }
  await db.activity.create({ data: { actorId: user.id, gameId: b.gameId, kind: "build.deleted", summary: `removed v${b.version}` } });
  revalidatePath(`/games/${b.game.slug}`);
}

/**
 * Site admins: allow a build whose scan could not finish because engines are
 * missing (ClamAV/YARA not installed). It is rescanned right away; it only turns
 * Clean if the built-in checks pass and nothing is flagged. Quarantined builds
 * (real detections) can never be overridden.
 */
export async function overrideScan(buildId: string) {
  const user = await requireStaff("ADMIN");
  const b = await db.build.findUniqueOrThrow({
    where: { id: buildId },
    include: { game: true, findings: { where: { severity: { in: ["MALICIOUS", "POLICY"] } } } },
  });
  if (b.scanStatus !== "ERROR" || b.findings.length) throw new Error("Only builds whose scan could not finish, with nothing flagged, can be allowed");
  // Conditional: still ERROR and still nothing blocking, at the moment of the write.
  const { count } = await db.build.updateMany({
    where: { id: buildId, scanStatus: "ERROR", findings: { none: { severity: { in: ["MALICIOUS", "POLICY"] } } } },
    data: { scanOverrideAt: new Date(), scanOverrideById: user.id, scanStatus: "QUEUED", scanStartedAt: null, scanFinishedAt: null, scanAttempts: 0 },
  });
  if (!count) throw new Error("That build changed. Reload and try again.");
  await db.activity.create({ data: { actorId: user.id, gameId: b.gameId, kind: "build.scan_override", summary: `allowed v${b.version} without the full malware scan` } });
  revalidatePath("/admin");
  revalidatePath(`/games/${b.game.slug}`);
}

/** Staff (mods and up): send a build back through the scanner (e.g. after signature updates). */
export async function rescanBuild(buildId: string) {
  const user = await requireStaff("MOD");
  // Never requeue a build the worker is scanning right now.
  const { count } = await db.build.updateMany({
    where: { id: buildId, scanStatus: { notIn: ["QUEUED", "SCANNING"] } },
    data: { scanStatus: "QUEUED", scanStartedAt: null, scanFinishedAt: null, scanAttempts: 0 },
  });
  if (!count) throw new Error("That build is already queued or being scanned.");
  const b = await db.build.findUniqueOrThrow({ where: { id: buildId } });
  await db.activity.create({ data: { actorId: user.id, gameId: b.gameId, kind: "build.rescan", summary: `sent v${b.version} back through the scanner` } });
  revalidatePath("/admin");
}

export async function adminDeleteBuild(buildId: string) {
  const user = await requireStaff("ADMIN");
  const b = await db.build.findUniqueOrThrow({ where: { id: buildId }, include: { game: true } });
  const { rm } = await import("node:fs/promises");
  const { resolveStored } = await import("@/lib/storage");
  await rm(resolveStored(b.storagePath), { force: true });
  await db.build.delete({ where: { id: buildId } });
  if (b.game.pendingBuildId === b.id) {
    await db.game.update({ where: { id: b.gameId }, data: { pendingBuildId: null, reviewRequestedAt: null } });
  }
  if (b.game.releasedBuildId === b.id) {
    await db.game.update({ where: { id: b.gameId }, data: { releasedBuildId: null, status: "DRAFT" } });
  }
  await db.activity.create({ data: { actorId: user.id, gameId: b.gameId, kind: "build.admin_deleted", summary: `deleted v${b.version} (${b.scanStatus.toLowerCase()}) as site admin` } });
  revalidatePath("/admin");
}

// ---------- Projects ----------

const ProjectInput = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(4000).default(""),
});

export async function createProject(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const p = ProjectInput.safeParse(Object.fromEntries(form));
  if (!p.success) return { error: p.error.issues[0]?.message ?? "Invalid input" };
  const slug = await uniqueSlug(p.data.name, async (s) => !!(await db.project.findUnique({ where: { slug: s } })));
  const project = await db.project.create({ data: { slug, ...p.data, ownerId: user.id } });
  await db.activity.create({ data: { actorId: user.id, projectId: project.id, kind: "project.created", summary: `started ${project.name}` } });
  redirect(`/projects/${slug}`);
}

const MessageInput = z.object({
  projectId: z.string(),
  channel: z.string().regex(/^[a-z0-9-]{1,24}$/).default("general"),
  body: z.string().trim().min(1).max(4000),
});

export async function postMessage(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const p = MessageInput.safeParse(Object.fromEntries(form));
  if (!p.success) return { error: "Message can't be empty" };
  const r = await getRole(user.id, { projectId: p.data.projectId });
  if (!r) return { error: "Join the project to chat" };
  // Threaded replies (parentId) aren't accepted from clients until they're scoped to the project.
  await db.message.create({ data: { projectId: p.data.projectId, channel: p.data.channel, body: p.data.body, authorId: user.id } });
  revalidatePath("/projects/[slug]", "page");
  return { ok: "sent" };
}

export async function addTask(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const projectId = String(form.get("projectId") ?? "");
  const title = String(form.get("title") ?? "").trim().slice(0, 200);
  if (!title) return { error: "Task needs a title" };
  const r = await getRole(user.id, { projectId });
  if (!roleAtLeast(r?.role, "CONTRIBUTOR")) return { error: "Contributors only" };
  await db.task.create({ data: { projectId, title } });
  revalidatePath("/projects/[slug]", "page");
  return { ok: "added" };
}

export async function moveTask(taskId: string, status: "TODO" | "DOING" | "DONE") {
  const user = await requireUser();
  const t = await db.task.findUniqueOrThrow({ where: { id: taskId } });
  const r = await getRole(user.id, { projectId: t.projectId });
  if (!roleAtLeast(r?.role, "CONTRIBUTOR")) throw new Error("Contributors only");
  await db.task.update({ where: { id: taskId }, data: { status, assigneeId: status === "DOING" ? user.id : t.assigneeId } });
  revalidatePath("/projects/[slug]", "page");
}

// ---------- Keys ----------

const KeyInput = z.object({
  target: z.enum(["game", "project"]),
  targetId: z.string().min(1),
  role: z.enum(KEY_ROLES),
  label: z.string().trim().max(60).default(""),
  maxUses: z.coerce.number().int().min(1).max(10_000).optional().or(z.literal("").transform(() => undefined)),
  expiresInDays: z.coerce.number().int().min(1).max(365).optional().or(z.literal("").transform(() => undefined)),
  dailyDownloadLimit: z.coerce.number().int().min(1).max(1000).optional().or(z.literal("").transform(() => undefined)),
  accessExpiresWithKey: z.literal("on").optional(),
});

export async function createKeyAction(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser({ fresh: true });
  const p = KeyInput.safeParse(Object.fromEntries(form));
  if (!p.success) return { error: p.error.issues[0]?.message ?? "Invalid key terms" };
  const d = p.data;
  try {
    const { code } = await createKey(user.id, d.target === "game" ? { gameId: d.targetId } : { projectId: d.targetId }, {
      role: d.role,
      label: d.label,
      maxUses: d.maxUses ?? null,
      expiresAt: d.expiresInDays ? new Date(Date.now() + d.expiresInDays * 86_400_000) : null,
      dailyDownloadLimit: d.dailyDownloadLimit ?? null,
      accessExpiresWithKey: !!d.accessExpiresWithKey,
    });
    revalidatePath("/keys");
    return { ok: "Key created. Copy it now; it won't be shown again.", code };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't create key" };
  }
}

export async function revokeKey(keyId: string) {
  const user = await requireUser();
  const k = await db.accessKey.findUniqueOrThrow({ where: { id: keyId } });
  const r = await getRole(user.id, k.gameId ? { gameId: k.gameId } : { projectId: k.projectId! });
  if (!roleAtLeast(r?.role, "ADMIN")) throw new Error("Admins only");
  await db.accessKey.update({ where: { id: keyId }, data: { revokedAt: new Date() } });
  revalidatePath("/keys");
}

export type RedeemState =
  | { error?: string; code?: string; preview?: Awaited<ReturnType<typeof previewKey>> }
  | undefined;

/** Two steps: "review" shows the key's terms without spending a use; "accept" redeems. */
export async function redeemKeyAction(_: RedeemState, form: FormData): Promise<RedeemState> {
  const user = await requireUser({ fresh: true });
  const code = String(form.get("code") ?? "");
  if (code.replace(/[^A-Za-z0-9]/g, "").length < 10) return { error: "That doesn't look like a Pod key", code };
  if (form.get("intent") !== "accept") {
    try {
      return { code, preview: await previewKey(user.id, code) };
    } catch (e) {
      if (e instanceof KeyError) return { error: e.message, code };
      throw e;
    }
  }
  try {
    const { target } = await redeemKey(user.id, code);
    if ("gameId" in target) {
      const g = await db.game.findUniqueOrThrow({ where: { id: target.gameId } });
      redirect(`/games/${g.slug}`);
    }
    const pr = await db.project.findUniqueOrThrow({ where: { id: target.projectId } });
    redirect(`/projects/${pr.slug}`);
  } catch (e) {
    if (e instanceof KeyError) return { error: e.message, code };
    throw e; // includes Next's redirect signal
  }
}
