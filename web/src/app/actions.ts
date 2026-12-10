"use server";
// All mutations. Every action re-checks the session and the caller's role.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { signIn, signOut } from "@/auth";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { createKey, getRole, KeyError, previewKey, redeemKey } from "@/lib/access";
import { KEY_ROLES, roleAtLeast, slugify } from "@/lib/domain";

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
  coverUrl: z.union([z.literal(""), z.string().url().startsWith("https://")]).default(""),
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
      repoUrl: d.repoUrl || null, coverUrl: d.coverUrl || null,
      visibility: d.visibility, ownerId: user.id, projectId: d.projectId || null,
    },
  });
  await db.activity.create({ data: { actorId: user.id, gameId: game.id, projectId: game.projectId, kind: "game.created", summary: `created ${game.title}` } });
  redirect(`/upload/${game.slug}`);
}

// Returns an error message instead of throwing: production masks thrown messages.
/**
 * Promote one exact, Clean build to be the public release (and publish the game).
 * Only admins/owners; uploading alone never changes what players download.
 */
export async function publishGame(gameId: string, buildId: string): Promise<{ error?: string }> {
  const user = await requireUser({ fresh: true });
  const r = await getRole(user.id, { gameId });
  if (!roleAtLeast(r?.role, "ADMIN")) return { error: "Only admins can publish" };
  const build = await db.build.findFirst({ where: { id: buildId, gameId } });
  if (!build) return { error: "That build doesn't belong to this game" };
  if (build.scanStatus !== "CLEAN") return { error: "Only a build that passed every scan can be released" };
  const quarantined = await db.build.findFirst({ where: { gameId, scanStatus: "QUARANTINED" } });
  if (quarantined) return { error: "Remove quarantined builds first" };
  const game = await db.game.update({ where: { id: gameId }, data: { status: "PUBLISHED", releasedBuildId: build.id } });
  await db.activity.create({ data: { actorId: user.id, gameId, kind: "game.published", summary: `released v${build.version} of ${game.title}` } });
  revalidatePath(`/games/${game.slug}`);
  revalidatePath("/store");
  return {};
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

/** Site admins: send a build back through the scanner (e.g. after signature updates). */
export async function rescanBuild(buildId: string) {
  const user = await requireUser();
  if (!user.isAdmin) throw new Error("Site admins only");
  await db.build.update({ where: { id: buildId }, data: { scanStatus: "QUEUED", scanStartedAt: null, scanFinishedAt: null, scanAttempts: 0 } });
  revalidatePath("/admin");
}

export async function adminDeleteBuild(buildId: string) {
  const user = await requireUser();
  if (!user.isAdmin) throw new Error("Site admins only");
  const b = await db.build.findUniqueOrThrow({ where: { id: buildId } });
  const { rm } = await import("node:fs/promises");
  const { resolveStored } = await import("@/lib/storage");
  await rm(resolveStored(b.storagePath), { force: true });
  await db.build.delete({ where: { id: buildId } });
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
