import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { revalidatePodMembership } from "@/lib/pod";
import { effectiveRole, isOwner, isSiteAdmin, isStaff } from "@/lib/staff";

/**
 * Current user, or null. Enforces bans and periodic Pod re-verification.
 * `fresh` forces a Discord re-check if the last one is over 10 minutes old;
 * use it for sensitive actions (uploads, keys, publishing, redeeming).
 *
 * Staff flags are derived from `siteRole`:
 *   isStaff (mod+), isAdmin (admin+), isOwner.
 */
export const getUser = cache(async (fresh: boolean = false) => {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;
  const found = await db.user.findUnique({ where: { id } });
  if (!found || found.bannedAt) return null;
  // Cookies issued before a suspension stay dead even after it's lifted.
  if ((session.sv ?? 0) !== found.sessionVersion) return null;
  const siteRole = effectiveRole(found);
  if (siteRole !== found.siteRole) {
    // Owner removed from the env list: drop the stored role now.
    await db.user.update({ where: { id }, data: { siteRole } }).catch(() => {});
  }
  const row = { ...found, siteRole };
  const pod = await revalidatePodMembership(row, { fresh });
  if (!pod.ok) return null;
  // "Last seen" for the members list, written at most every 5 minutes.
  if (!row.lastSeenAt || Date.now() - row.lastSeenAt.getTime() > 5 * 60_000) {
    await db.user.update({ where: { id }, data: { lastSeenAt: new Date() } }).catch(() => {});
  }
  return { ...row, isStaff: isStaff(row.siteRole), isAdmin: isSiteAdmin(row.siteRole), isOwner: isOwner(row.siteRole) };
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getUser>>>;

export async function requireUser(opts: { fresh?: boolean } = {}): Promise<CurrentUser> {
  const user = await getUser(!!opts.fresh);
  if (!user) redirect("/signin");
  return user;
}

/** Pages: mods and up. Everyone else gets a 404 (staff pages aren't advertised). */
export async function requireStaffPage() {
  const user = await requireUser();
  if (!user.isStaff) notFound();
  return user;
}

/** Server actions: throws for anyone below `level`. */
export async function requireStaff(level: "MOD" | "ADMIN" | "OWNER" = "MOD") {
  const user = await requireUser({ fresh: true });
  const ok = level === "MOD" ? user.isStaff : level === "ADMIN" ? user.isAdmin : user.isOwner;
  if (!ok) throw new Error(level === "MOD" ? "Staff only" : level === "ADMIN" ? "Site admins only" : "Owner only");
  return user;
}
