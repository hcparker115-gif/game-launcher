// Site staff roles. Pure helpers (safe to import anywhere).
//
//   OWNER  set only by OWNER_DISCORD_IDS (or legacy ADMIN_DISCORD_IDS) in the server env.
//          Everything, including adding/removing admins. Can't be changed from the site.
//   ADMIN  everything except managing admins: roles for mods, bans, scan overrides,
//          deleting builds, featuring games, the announcement banner.
//   MOD    the review desk: approve / send back releases, rescans, take games down,
//          ban regular members, read the site log.

export const SITE_ROLES = ["MOD", "ADMIN", "OWNER"] as const;
export type SiteRole = (typeof SITE_ROLES)[number];

const RANK: Record<string, number> = { MOD: 1, ADMIN: 2, OWNER: 3 };

export function staffRank(role: string | null | undefined) {
  return role ? (RANK[role] ?? 0) : 0;
}

export const isStaff = (role: string | null | undefined) => staffRank(role) >= 1;
export const isSiteAdmin = (role: string | null | undefined) => staffRank(role) >= 2;
export const isOwner = (role: string | null | undefined) => staffRank(role) >= 3;

export const ROLE_LABEL: Record<string, string> = { OWNER: "Owner", ADMIN: "Admin", MOD: "Mod" };

/** Discord IDs that are site owners, from the server environment. */
export function ownerDiscordIds() {
  const raw = `${process.env.OWNER_DISCORD_IDS ?? ""},${process.env.ADMIN_DISCORD_IDS ?? ""}`;
  return new Set(raw.split(",").map((s) => s.trim()).filter(Boolean));
}

/**
 * The role that actually counts right now. A stored OWNER whose Discord ID has
 * been removed from the env list is a plain member immediately, not just after
 * their next sign-in. (Fixture accounts without Discord keep their stored role.)
 */
export function effectiveRole(u: { siteRole: string | null; discordId: string | null }) {
  if (u.siteRole === "OWNER" && u.discordId && !ownerDiscordIds().has(u.discordId)) return null;
  return u.siteRole;
}

/**
 * Can `actor` give `target` the role `next` (null = plain member)?
 * Owners manage admins and mods; admins manage mods only. Nobody edits an
 * owner or themselves from the site.
 */
export function canSetRole(actor: { id: string; siteRole: string | null }, target: { id: string; siteRole: string | null }, next: string | null) {
  if (actor.id === target.id) return false;
  if (isOwner(target.siteRole) || next === "OWNER") return false;
  if (next !== null && !SITE_ROLES.includes(next as SiteRole)) return false;
  if (isOwner(actor.siteRole)) return true;
  if (isSiteAdmin(actor.siteRole)) return staffRank(target.siteRole) <= 1 && staffRank(next) <= 1;
  return false;
}

/** Mods can ban members; admins can also ban mods; owners can ban admins. Never an owner or yourself. */
export function canBan(actor: { id: string; siteRole: string | null }, target: { id: string; siteRole: string | null }) {
  if (actor.id === target.id || isOwner(target.siteRole)) return false;
  return isStaff(actor.siteRole) && staffRank(actor.siteRole) > staffRank(target.siteRole);
}
