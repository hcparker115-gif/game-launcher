// Discord "The Pod" membership checks.
import "server-only";
import { db } from "@/lib/db";

const DISCORD_API = "https://discord.com/api/v10";

export type PodCheck =
  | { ok: true; roles: string[] }
  | { ok: false; reason: "not_member" | "missing_role" | "token_invalid" | "misconfigured" | "discord_error" };

export function devLoginEnabled() {
  return process.env.DEV_LOGIN === "true" && process.env.NODE_ENV !== "production";
}

/** Ask Discord whether the token's owner is in The Pod (needs scope guilds.members.read). */
export async function checkPodMembership(accessToken: string): Promise<PodCheck> {
  const guildId = process.env.POD_GUILD_ID;
  if (!guildId) return { ok: false, reason: "misconfigured" };

  const res = await fetch(`${DISCORD_API}/users/@me/guilds/${guildId}/member`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (res.status === 401) return { ok: false, reason: "token_invalid" };
  if (res.status === 404 || res.status === 403) return { ok: false, reason: "not_member" };
  if (!res.ok) return { ok: false, reason: "discord_error" };

  const member = (await res.json()) as { roles?: string[]; pending?: boolean };
  // Members who haven't passed the server's membership screening are not in yet.
  if (member.pending) return { ok: false, reason: "not_member" };
  const roles = member.roles ?? [];
  const required = process.env.POD_REQUIRED_ROLE_ID;
  if (required && !roles.includes(required)) return { ok: false, reason: "missing_role" };
  return { ok: true, roles };
}

async function refreshDiscordToken(accountId: string, refreshToken: string) {
  const res = await fetch(`${DISCORD_API}/oauth2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      client_id: process.env.AUTH_DISCORD_ID ?? "",
      client_secret: process.env.AUTH_DISCORD_SECRET ?? "",
    }),
    cache: "no-store",
  });
  if (!res.ok) return null;
  const t = (await res.json()) as { access_token: string; refresh_token?: string; expires_in?: number };
  await db.account.update({
    where: { id: accountId },
    data: {
      access_token: t.access_token,
      refresh_token: t.refresh_token ?? refreshToken,
      expires_at: t.expires_in ? Math.floor(Date.now() / 1000) + t.expires_in : null,
    },
  });
  return t.access_token;
}

/**
 * Re-confirm a signed-in user is still in The Pod, at most every POD_RECHECK_HOURS.
 * Returns true when the user may continue.
 */
export async function revalidatePodMembership(user: { id: string; podVerifiedAt: Date | null }, opts: { fresh?: boolean } = {}): Promise<PodCheck> {
  // Sensitive actions (uploads, keys, publishing) re-check within 10 minutes.
  const maxAgeMs = opts.fresh ? 10 * 60_000 : Number(process.env.POD_RECHECK_HOURS ?? "1") * 3_600_000;
  if (user.podVerifiedAt && Date.now() - user.podVerifiedAt.getTime() < maxAgeMs) {
    return { ok: true, roles: [] };
  }

  const account = await db.account.findFirst({ where: { userId: user.id, provider: "discord" } });
  if (!account) {
    // Seeded dev users have no Discord account.
    return devLoginEnabled() ? { ok: true, roles: [] } : { ok: false, reason: "token_invalid" };
  }

  let token = account.access_token;
  const expired = account.expires_at != null && account.expires_at * 1000 < Date.now() + 60_000;
  if ((!token || expired) && account.refresh_token) token = await refreshDiscordToken(account.id, account.refresh_token);
  if (!token) return { ok: false, reason: "token_invalid" };

  let check = await checkPodMembership(token);
  if (!check.ok && check.reason === "token_invalid" && account.refresh_token) {
    const fresh = await refreshDiscordToken(account.id, account.refresh_token);
    if (fresh) check = await checkPodMembership(fresh);
  }
  // A brief Discord outage shouldn't lock everyone out, but the grace period is
  // capped: without a successful check in POD_MAX_GRACE_HOURS, access ends.
  const graceMs = Number(process.env.POD_MAX_GRACE_HOURS ?? "6") * 3_600_000;
  if (!check.ok && check.reason === "discord_error" && user.podVerifiedAt && Date.now() - user.podVerifiedAt.getTime() < graceMs) {
    return { ok: true, roles: [] };
  }

  if (check.ok) await db.user.update({ where: { id: user.id }, data: { podVerifiedAt: new Date() } });
  else await db.user.update({ where: { id: user.id }, data: { podVerifiedAt: null } });
  return check;
}
