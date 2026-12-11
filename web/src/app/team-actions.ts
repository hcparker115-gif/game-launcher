"use server";
// Round 3 (debate verdict): report -> fix -> retest, build credits and AI disclosure,
// playtest asks, and rollback notes.
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionState } from "@/app/actions";
import { db } from "@/lib/db";
import { getRole } from "@/lib/access";
import { roleAtLeast } from "@/lib/domain";
import { ACCESS_TAGS, DEVICES, SUPPORTS } from "@/lib/addons";
import { canPlayBuild } from "@/lib/play";
import { requireUser } from "@/lib/session";

async function teamRole(userId: string, isStaff: boolean, gameId: string) {
  const r = await getRole(userId, { gameId });
  return { isTeam: roleAtLeast(r?.role, "CONTRIBUTOR"), isAdmin: roleAtLeast(r?.role, "ADMIN"), isStaff };
}

// ---------- Report, fix, retest ----------

const ReportInput = z.object({
  buildId: z.string().min(1),
  kind: z.enum(["BUG", "IDEA", "OTHER"]),
  expected: z.string().trim().max(2000).default(""),
  happened: z.string().trim().min(10, "Tell the team what happened (at least 10 characters).").max(4000),
  // The game's own details, shown to the reporter first; sent only if they leave the box ticked.
  context: z.string().max(4000).default(""),
  includeContext: z.string().optional(),
});

export async function createReport(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const p = ReportInput.safeParse(Object.fromEntries(form));
  if (!p.success) return { error: p.error.issues[0]?.message ?? "Invalid report" };
  // Same rule as playing it: you can only report on a build you're allowed to run.
  const build = await canPlayBuild(user, p.data.buildId);
  if (!build) return { error: "You don't have access to that build." };
  const today = await db.report.count({ where: { userId: user.id, gameId: build.gameId, createdAt: { gt: new Date(Date.now() - 86400_000) } } });
  if (today >= 10) return { error: "That's 10 reports today for this game. Thanks! Try again tomorrow." };
  let context = "";
  if (p.data.includeContext && p.data.context) {
    try {
      const v = JSON.parse(p.data.context);
      if (v && typeof v === "object" && !Array.isArray(v)) {
        context = JSON.stringify(Object.fromEntries(Object.entries(v).slice(0, 20).map(([k, x]) => [String(k).slice(0, 40), String(x).slice(0, 200)])));
      }
    } catch { /* ignore malformed context */ }
  }
  await db.report.create({
    data: { gameId: build.gameId, buildId: build.id, version: build.version, userId: user.id, kind: p.data.kind, expected: p.data.expected, happened: p.data.happened, context },
  });
  await db.activity.create({ data: { actorId: user.id, gameId: build.gameId, kind: "report.created", summary: `filed a ${p.data.kind.toLowerCase()} report on v${build.version} of ${build.game.title}` } });
  revalidatePath(`/games/${build.game.slug}`);
  return { ok: "Sent to the team. You'll be asked to check the fix when they ship one." };
}

/** Team (contributors and up): mark a report fixed in a build, won't-fix, or reopen it. Can file it as a project task. */
export async function updateReport(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const id = String(form.get("reportId") ?? "");
  const status = String(form.get("status") ?? "");
  const note = String(form.get("note") ?? "").trim().slice(0, 1000);
  const fixedInBuildId = String(form.get("fixedInBuildId") ?? "") || null;
  const r = await db.report.findUnique({ where: { id }, include: { game: true } });
  if (!r) return { error: "Report not found" };
  const role = await teamRole(user.id, user.isStaff, r.gameId);
  if (!role.isTeam && !role.isStaff) return { error: "Only the game's team can update reports." };

  if (form.get("task") === "1") {
    if (!r.game.projectId) return { error: "This game isn't part of a project, so there's no task board." };
    if (r.taskId) return { error: "Already on the task board." };
    const task = await db.task.create({ data: { projectId: r.game.projectId, title: `[v${r.version}] ${r.happened.slice(0, 120)}` } });
    await db.report.update({ where: { id }, data: { taskId: task.id } });
    revalidatePath(`/games/${r.game.slug}/reports`);
    return { ok: "Added to the project's task board." };
  }

  if (status === "FIXED") {
    if (!fixedInBuildId) return { error: "Pick the build that has the fix." };
    const fix = await db.build.findFirst({ where: { id: fixedInBuildId, gameId: r.gameId } });
    if (!fix) return { error: "That build isn't part of this game." };
    await db.report.update({ where: { id }, data: { status: "FIXED", fixedInBuildId: fix.id, fixNote: note, closedAt: null } });
  } else if (status === "WONTFIX") {
    await db.report.update({ where: { id }, data: { status: "WONTFIX", fixNote: note, closedAt: new Date() } });
  } else if (status === "OPEN") {
    await db.report.update({ where: { id }, data: { status: "OPEN", fixedInBuildId: null, closedAt: null } });
  } else return { error: "Unknown status" };
  await db.activity.create({ data: { actorId: user.id, gameId: r.gameId, kind: "report.updated", summary: `marked a report on ${r.game.title} ${status.toLowerCase()}` } });
  revalidatePath(`/games/${r.game.slug}/reports`);
  revalidatePath("/library");
  return { ok: status === "FIXED" ? "Marked fixed. The reporter will be asked to confirm." : "Updated." };
}

/** The reporter confirms the fix, or says it's still broken (reopens). */
export async function confirmReport(reportId: string, works: boolean) {
  const user = await requireUser();
  const r = await db.report.findUniqueOrThrow({ where: { id: reportId }, include: { game: true } });
  if (r.userId !== user.id || r.status !== "FIXED") return;
  await db.report.update({ where: { id: r.id }, data: works ? { status: "CONFIRMED", closedAt: new Date() } : { status: "OPEN", fixedInBuildId: null } });
  await db.activity.create({ data: { actorId: user.id, gameId: r.gameId, kind: works ? "report.confirmed" : "report.reopened", summary: works ? `confirmed a fix in ${r.game.title}` : `says a fix in ${r.game.title} didn't work` } });
  revalidatePath(`/games/${r.game.slug}`);
  revalidatePath("/library");
}

// ---------- Build details: credits, AI disclosure, playtest ask, save note ----------

const BuildDetails = z.object({
  buildId: z.string().min(1),
  credits: z.string().trim().max(2000).default(""),
  aiDisclosure: z.string().trim().max(2000).default(""),
  saveNote: z.string().trim().max(500).default(""),
  playtestQuestion: z.string().trim().max(300).default(""),
  playtestMinutes: z.string().default(""),
  playtestUntil: z.string().default(""),
});

/** First Move, launch options, devices and accessibility tags from the build details form. */
function buildAddonFields(form: FormData): { firstMove: string; supports: string; devices: string; access: string } | { error: string } {
  const str = (k: string, max: number) => String(form.get(k) ?? "").trim().slice(0, max);
  const controls = [1, 2, 3].map((n) => [str(`fmKey${n}`, 40), str(`fmAct${n}`, 80)] as [string, string]).filter(([k, a]) => k && a);
  const num = (k: string) => { const v = str(k, 6); if (!v) return null; const n = Math.round(Number(v)); return Number.isFinite(n) && n > 0 && n <= 600 ? n : NaN; };
  const min = num("fmMin"), max = num("fmMax");
  if (Number.isNaN(min) || Number.isNaN(max)) return { error: "Round time is in whole minutes (1–600)." };
  if (min && max && max < min) return { error: "The longest round can't be shorter than the shortest." };
  const goal = str("fmGoal", 160), unit = str("fmUnit", 30);
  const fm = goal || controls.length || min ? JSON.stringify({ goal, controls, unit, min, max }) : "";
  const pick = <T extends { id: string }>(list: readonly T[], key: string) => JSON.stringify(list.map((x) => x.id).filter((id) => form.getAll(key).includes(id)));
  const devices: Record<string, string> = {};
  for (const d of DEVICES) { const l = String(form.get(`dev-${d.id}`) ?? ""); if (l === "ready" || l === "playable" || l === "no") devices[d.id] = l; }
  return { firstMove: fm, supports: pick(SUPPORTS, "supports"), devices: JSON.stringify(devices), access: pick(ACCESS_TAGS, "access") };
}

export async function saveBuildDetails(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const p = BuildDetails.safeParse(Object.fromEntries(form));
  if (!p.success) return { error: p.error.issues[0]?.message ?? "Invalid details" };
  const b = await db.build.findUnique({ where: { id: p.data.buildId }, include: { game: true } });
  if (!b) return { error: "Build not found" };
  const role = await teamRole(user.id, user.isStaff, b.gameId);
  if (!role.isTeam) return { error: "Only the game's team can edit build details." };
  const minutes = p.data.playtestMinutes ? Math.max(1, Math.min(600, Math.round(Number(p.data.playtestMinutes)) || 0)) : null;
  const until = p.data.playtestUntil ? new Date(`${p.data.playtestUntil}T23:59:59`) : null;
  if (until && Number.isNaN(until.getTime())) return { error: "Bad deadline date" };
  const addons = form.has("addons") ? buildAddonFields(form) : {};
  if ("error" in addons) return { error: addons.error as string };
  await db.build.update({
    where: { id: b.id },
    data: {
      credits: p.data.credits, aiDisclosure: p.data.aiDisclosure, saveNote: p.data.saveNote,
      playtestQuestion: p.data.playtestQuestion, playtestMinutes: p.data.playtestQuestion ? minutes : null, playtestUntil: p.data.playtestQuestion ? until : null,
      ...addons,
    },
  });
  revalidatePath(`/games/${b.game.slug}`);
  revalidatePath("/library");
  return { ok: "Saved." };
}
