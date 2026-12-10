import "server-only";
import { db } from "@/lib/db";
import { parseJsonList } from "@/lib/domain";
import { activeMembershipWhere } from "@/lib/access";

const cardInclude = {
  owner: { select: { name: true } },
  project: { select: { name: true, slug: true } },
  builds: { orderBy: { createdAt: "desc" as const }, take: 1, select: { scanStatus: true, version: true } },
};

/** Games this user may see in the catalog: published Pod-wide games + anything they belong to. */
export async function visibleGames(userId: string) {
  const memberships = await db.membership.findMany({ where: { userId, ...activeMembershipWhere() }, select: { gameId: true, projectId: true } });
  const gameIds = memberships.map((m) => m.gameId).filter(Boolean) as string[];
  const projectIds = memberships.map((m) => m.projectId).filter(Boolean) as string[];
  return db.game.findMany({
    where: {
      takenDownAt: null,
      OR: [
        { status: "PUBLISHED", visibility: "POD" },
        { status: "PUBLISHED", id: { in: gameIds } },
        { status: "PUBLISHED", projectId: { in: projectIds } },
      ],
    },
    include: cardInclude,
    // Staff-featured games first, then the most recently updated.
    orderBy: [{ featuredAt: { sort: "desc", nulls: "last" } }, { updatedAt: "desc" }],
  });
}

export type CatalogGame = Awaited<ReturnType<typeof visibleGames>>[number];

export function facets(games: CatalogGame[]) {
  const tags = new Set<string>();
  const tools = new Set<string>();
  for (const g of games) {
    parseJsonList(g.tags).forEach((t) => tags.add(t));
    parseJsonList(g.aiTools).forEach((t) => tools.add(t));
  }
  return { tags: [...tags].sort(), tools: [...tools].sort() };
}

/** Games and projects the user owns or belongs to (any status). */
export async function myStuff(userId: string) {
  const memberships = await db.membership.findMany({ where: { userId, ...activeMembershipWhere() }, select: { gameId: true, projectId: true, role: true } });
  const projectIds = memberships.map((m) => m.projectId).filter(Boolean) as string[];
  const games = await db.game.findMany({
    where: {
      OR: [
        { ownerId: userId },
        { id: { in: memberships.map((m) => m.gameId).filter(Boolean) as string[] } },
        { projectId: { in: projectIds } },
      ],
    },
    include: cardInclude,
    orderBy: { updatedAt: "desc" },
  });
  const projects = await db.project.findMany({
    where: { OR: [{ ownerId: userId }, { id: { in: projectIds } }] },
    include: { _count: { select: { members: true, games: true, tasks: true } }, owner: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });
  return { games, projects, memberships };
}
