import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { revalidatePodMembership } from "@/lib/pod";

/**
 * Current user, or null. Enforces bans and periodic Pod re-verification.
 * `fresh` forces a Discord re-check if the last one is over 10 minutes old;
 * use it for sensitive actions (uploads, keys, publishing, redeeming).
 */
export const getUser = cache(async (fresh: boolean = false) => {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;
  const user = await db.user.findUnique({ where: { id } });
  if (!user || user.bannedAt) return null;
  const pod = await revalidatePodMembership(user, { fresh });
  if (!pod.ok) return null;
  return user;
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getUser>>>;

export async function requireUser(opts: { fresh?: boolean } = {}): Promise<CurrentUser> {
  const user = await getUser(!!opts.fresh);
  if (!user) redirect("/signin");
  return user;
}
