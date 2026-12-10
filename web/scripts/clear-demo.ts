// Removes the demo fixtures created by prisma/seed.ts (dev-* users and everything they own),
// leaving real Discord accounts and their content alone.
//   npx tsx scripts/clear-demo.ts          -> dry run (counts only)
//   npx tsx scripts/clear-demo.ts --apply  -> delete
import "dotenv/config";
import { readdir, rm } from "node:fs/promises";
import path from "node:path";
import { db } from "../src/lib/db";
import { CLEAN_DIR, QUARANTINE_DIR } from "../src/lib/storage";

const apply = process.argv.includes("--apply");

async function main() {
  const demoUsers = await db.user.findMany({ where: { OR: [{ id: { startsWith: "dev-" } }, { id: "selftest-user" }] }, select: { id: true } });
  const ids = demoUsers.map((u) => u.id);
  const realUsers = await db.user.findMany({ where: { id: { notIn: ids } }, select: { name: true } });

  const projects = await db.project.findMany({ where: { ownerId: { in: ids } }, select: { id: true, name: true } });
  const games = await db.game.findMany({
    where: { OR: [{ ownerId: { in: ids } }, { projectId: { in: projects.map((p) => p.id) } }] },
    select: { id: true, title: true },
  });
  const gameIds = games.map((g) => g.id);
  const projectIds = projects.map((p) => p.id);

  console.log(`Demo users: ${ids.length}  Real users kept: ${realUsers.map((u) => u.name).join(", ") || "none"}`);
  console.log(`Demo projects: ${projects.map((p) => p.name).join(", ") || "none"}`);
  console.log(`Demo games: ${games.map((g) => g.title).join(", ") || "none"}`);
  if (!apply) return console.log("Dry run. Re-run with --apply to delete.");

  const scope = { OR: [{ gameId: { in: gameIds } }, { projectId: { in: projectIds } }] };
  await db.$transaction([
    db.game.updateMany({ where: { id: { in: gameIds } }, data: { releasedBuildId: null } }),
    db.download.deleteMany({ where: { OR: [{ userId: { in: ids } }, { build: { gameId: { in: gameIds } } }] } }),
    db.scanFinding.deleteMany({ where: { build: { gameId: { in: gameIds } } } }),
    db.scanStep.deleteMany({ where: { build: { gameId: { in: gameIds } } } }),
    db.build.deleteMany({ where: { gameId: { in: gameIds } } }),
    db.keyRedemption.deleteMany({ where: { OR: [{ userId: { in: ids } }, { key: scope }] } }),
    db.membership.deleteMany({ where: { OR: [{ userId: { in: ids } }, scope] } }),
    db.accessKey.deleteMany({ where: { OR: [{ createdById: { in: ids } }, scope] } }),
    db.message.deleteMany({ where: { OR: [{ authorId: { in: ids } }, { projectId: { in: projectIds } }] } }),
    db.task.deleteMany({ where: { projectId: { in: projectIds } } }),
    db.activity.deleteMany({ where: { OR: [{ actorId: { in: ids } }, scope] } }),
    db.game.deleteMany({ where: { id: { in: gameIds } } }),
    db.project.deleteMany({ where: { id: { in: projectIds } } }),
    db.session.deleteMany({ where: { userId: { in: ids } } }),
    db.account.deleteMany({ where: { userId: { in: ids } } }),
    db.user.deleteMany({ where: { id: { in: ids } } }),
  ]);

  // Seed files are named seed-*.bin.
  let files = 0;
  for (const dir of [CLEAN_DIR, QUARANTINE_DIR]) {
    for (const f of await readdir(dir).catch(() => [] as string[])) {
      if (f.startsWith("seed-")) { await rm(path.join(dir, f), { force: true }); files++; }
    }
  }
  console.log(`Deleted. Removed ${files} seed file(s).`);
}

main().finally(() => db.$disconnect());
