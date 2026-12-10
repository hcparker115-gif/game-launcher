import "server-only";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { hashKey } from "@/lib/access-core";
import { roleAtLeast, type KeyRole, type Role } from "@/lib/domain";

type Target = { gameId: string } | { projectId: string };
/** db, or a transaction client (so checks can run inside db.$transaction). */
export type Tx = Parameters<Parameters<typeof db.$transaction>[0]>[0];

function targetWhere(t: Target) {
  return "gameId" in t ? { gameId: t.gameId } : { projectId: t.projectId };
}

/**
 * Effective role of a user on a game or project, or null.
 * Owners are OWNER; key-granted memberships lapse if their key is revoked, or
 * expired when the key was created with accessExpiresWithKey.
 * A game also inherits roles from the project it belongs to.
 */
export async function getRole(userId: string, t: Target, client: Tx = db): Promise<{ role: Role; keyId: string | null } | null> {
  if ("gameId" in t) {
    const game = await client.game.findUnique({ where: { id: t.gameId }, select: { ownerId: true, projectId: true } });
    if (!game) return null;
    if (game.ownerId === userId) return { role: "OWNER", keyId: null };
    // A game role and an inherited project role can both apply; the higher one wins.
    const direct = await membershipRole(userId, t, client);
    const inherited = game.projectId ? await getRole(userId, { projectId: game.projectId }, client) : null;
    if (direct && inherited) return roleAtLeast(direct.role, inherited.role) ? direct : inherited;
    return direct ?? inherited;
  }
  const project = await client.project.findUnique({ where: { id: t.projectId }, select: { ownerId: true } });
  if (!project) return null;
  if (project.ownerId === userId) return { role: "OWNER", keyId: null };
  return membershipRole(userId, t, client);
}

/**
 * Prisma filter for memberships that still grant access. Every query that
 * lists things "you belong to" must use this, not raw membership rows.
 */
export function activeMembershipWhere(now = new Date()) {
  return {
    OR: [
      { keyId: null },
      {
        key: {
          revokedAt: null,
          OR: [{ accessExpiresWithKey: false }, { expiresAt: null }, { expiresAt: { gt: now } }],
        },
      },
    ],
  };
}

export function isGrantActive(key: { revokedAt: Date | null; accessExpiresWithKey: boolean; expiresAt: Date | null } | null) {
  if (!key) return true;
  if (key.revokedAt) return false;
  return !(key.accessExpiresWithKey && key.expiresAt && key.expiresAt < new Date());
}

async function membershipRole(userId: string, t: Target, client: Tx = db) {
  const m = await client.membership.findFirst({
    where: { userId, ...targetWhere(t) },
    include: { key: true },
  });
  if (!m || !isGrantActive(m.key)) return null;
  return { role: m.role as Role, keyId: m.keyId };
}

export async function canViewGame(userId: string, game: { id: string; visibility: string; status: string; ownerId: string }) {
  if (game.ownerId === userId) return true;
  const r = await getRole(userId, { gameId: game.id });
  if (r) return true;
  return game.visibility === "POD" && game.status === "PUBLISHED";
}

// ---------- Keys ----------

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I

export { hashKey, normalizeKey } from "@/lib/access-core";

function randomCode() {
  const bytes = randomBytes(20);
  let s = "";
  for (const b of bytes) s += ALPHABET[b % ALPHABET.length];
  // POD-XXXXX-XXXXX-XXXXX-XXXXX  (100 bits of entropy)
  return `POD-${s.slice(0, 5)}-${s.slice(5, 10)}-${s.slice(10, 15)}-${s.slice(15, 20)}`;
}

export type KeyTerms = {
  role: KeyRole;
  label?: string;
  maxUses?: number | null;
  expiresAt?: Date | null;
  dailyDownloadLimit?: number | null;
  accessExpiresWithKey?: boolean;
};

/** Creates a key. Returns the plaintext code exactly once; only its hash is stored. */
export async function createKey(creatorId: string, t: Target, terms: KeyTerms) {
  const mine = await getRole(creatorId, t);
  if (!mine || !roleAtLeast(mine.role, "ADMIN")) throw new Error("Only admins and owners can create keys.");
  // Admins can't mint keys that outrank themselves.
  if (mine.role !== "OWNER" && terms.role === "ADMIN") throw new Error("Only the owner can hand out admin keys.");
  if ("gameId" in t) {
    const g = await db.game.findUnique({ where: { id: t.gameId }, select: { takenDownAt: true } });
    if (g?.takenDownAt) throw new Error("Staff took this game down. New keys can't be made until it's restored.");
  }

  const code = randomCode();
  const key = await db.accessKey.create({
    data: {
      ...targetWhere(t),
      prefix: code.slice(0, 9),
      codeHash: hashKey(code),
      label: terms.label ?? "",
      role: terms.role,
      maxUses: terms.maxUses ?? null,
      expiresAt: terms.expiresAt ?? null,
      dailyDownloadLimit: terms.dailyDownloadLimit ?? null,
      accessExpiresWithKey: terms.accessExpiresWithKey ?? false,
      createdById: creatorId,
    },
  });
  return { key, code };
}

export class KeyError extends Error {}

/** Redeem a key: validates terms atomically and grants (or upgrades) membership. */
export async function redeemKey(userId: string, code: string) {
  const codeHash = hashKey(code);
  return db.$transaction(async (tx) => {
    const key = await tx.accessKey.findUnique({ where: { codeHash } });
    if (!key) throw new KeyError("That key doesn't exist.");
    if (key.revokedAt) throw new KeyError("That key was revoked by its owner.");
    if (key.expiresAt && key.expiresAt < new Date()) throw new KeyError("That key has expired.");
    const target: Target = key.gameId ? { gameId: key.gameId } : { projectId: key.projectId! };
    // Checked before a use is spent: keys to a game staff took down don't work.
    if (key.gameId) {
      const g = await tx.game.findUnique({ where: { id: key.gameId }, select: { takenDownAt: true } });
      if (!g || g.takenDownAt) throw new KeyError("That game was taken down by Reef staff. The key can't be used right now.");
    }

    const already = await tx.keyRedemption.findUnique({ where: { keyId_userId: { keyId: key.id, userId } } });
    if (already) throw new KeyError("You already redeemed this key.");

    // Conditional increment guards the max-uses limit against concurrent redemptions.
    const bumped = await tx.accessKey.updateMany({
      where: { id: key.id, ...(key.maxUses != null ? { uses: { lt: key.maxUses } } : {}) },
      data: { uses: { increment: 1 } },
    });
    if (bumped.count === 0) throw new KeyError("That key has no uses left.");

    await tx.keyRedemption.create({ data: { keyId: key.id, userId } });

    const existing = await tx.membership.findFirst({ where: { userId, ...targetWhere(target) }, include: { key: true } });
    if (!existing) {
      await tx.membership.create({ data: { userId, ...targetWhere(target), role: key.role, keyId: key.id } });
    } else if (!isGrantActive(existing.key)) {
      // The old grant was revoked or lapsed: the new key fully replaces it.
      await tx.membership.update({ where: { id: existing.id }, data: { role: key.role, keyId: key.id } });
    } else if (roleAtLeast(key.role, existing.role as Role) && key.role !== existing.role) {
      // Only ever upgrade an active grant: a lower key must not downgrade someone.
      await tx.membership.update({ where: { id: existing.id }, data: { role: key.role, keyId: key.id } });
    } else {
      // Nothing to gain: don't burn one of the owner's uses.
      throw new KeyError(`You already have ${existing.role.toLowerCase()} access here.`);
    }

    await tx.activity.create({
      data: { actorId: userId, ...targetWhere(target), kind: "key.redeemed", summary: `joined as ${key.role.toLowerCase()}` },
    });
    return { target, role: key.role };
  });
}

/** Read-only look at a key's terms so the recipient can review before spending a use. */
export async function previewKey(userId: string, code: string) {
  const key = await db.accessKey.findUnique({
    where: { codeHash: hashKey(code) },
    include: { game: { select: { title: true, takenDownAt: true } }, project: { select: { name: true } } },
  });
  if (!key) throw new KeyError("That key doesn't exist.");
  if (key.revokedAt) throw new KeyError("That key was revoked by its owner.");
  if (key.game?.takenDownAt) throw new KeyError("That game was taken down by Reef staff. The key can't be used right now.");
  if (key.expiresAt && key.expiresAt < new Date()) throw new KeyError("That key has expired.");
  if (key.maxUses != null && key.uses >= key.maxUses) throw new KeyError("That key has no uses left.");
  const mine = await db.keyRedemption.findUnique({ where: { keyId_userId: { keyId: key.id, userId } } });
  if (mine) throw new KeyError("You already redeemed this key.");
  return {
    destination: key.game?.title ?? key.project?.name ?? "?",
    kind: key.gameId ? "game" : "project",
    role: key.role,
    usesLeft: key.maxUses != null ? key.maxUses - key.uses : null,
    expiresAt: key.expiresAt?.toISOString() ?? null,
    accessExpiresWithKey: key.accessExpiresWithKey,
    dailyDownloadLimit: key.dailyDownloadLimit,
  };
}

/**
 * Atomically reserve one download against a key's daily limit: insert first,
 * then count. Concurrent requests can't both slip under the cap (worst case
 * both are refused, never both served).
 */
export async function reserveDownload(userId: string, buildId: string, keyId: string | null) {
  const key = keyId ? await db.accessKey.findUnique({ where: { id: keyId } }) : null;
  const row = await db.download.create({ data: { userId, buildId, keyId } });
  if (!key?.dailyDownloadLimit) return true;
  const since = new Date(Date.now() - 24 * 3600_000);
  const used = await db.download.count({ where: { userId, keyId, createdAt: { gte: since } } });
  if (used > key.dailyDownloadLimit) {
    await db.download.delete({ where: { id: row.id } });
    return false;
  }
  return true;
}

/**
 * Download rate check for key-granted access (display only; enforcement is
 * reserveDownload). Returns remaining downloads in the rolling 24h window, or
 * null when unlimited.
 */
export async function downloadAllowance(userId: string, keyId: string | null) {
  if (!keyId) return { allowed: true, remaining: null as number | null };
  const key = await db.accessKey.findUnique({ where: { id: keyId } });
  if (!key?.dailyDownloadLimit) return { allowed: true, remaining: null };
  const since = new Date(Date.now() - 24 * 3600_000);
  const used = await db.download.count({ where: { userId, keyId, createdAt: { gte: since } } });
  const remaining = Math.max(0, key.dailyDownloadLimit - used);
  return { allowed: remaining > 0, remaining };
}
