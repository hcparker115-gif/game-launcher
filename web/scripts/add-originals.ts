// Put the Reef Originals (../games) on the site as browser-playable games.
//   npx tsx scripts/add-originals.ts <ownerUserId> <version>       zip dist/, create games + queue builds for the scanner
//   npx tsx scripts/add-originals.ts <ownerUserId> <version> --release   once Clean: approve + release, as that owner
// Builds go through the normal pipeline: quarantine -> full scan -> Clean. Nothing skips the scanner.
import "dotenv/config";
import { createHash, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { db } from "../src/lib/db";
import { SCAN_STEPS } from "../src/lib/domain";
import { ensureStorage, QUARANTINE_DIR, storageKey } from "../src/lib/storage";

const [ownerId, version] = process.argv.slice(2);
const release = process.argv.includes("--release");
if (!ownerId || !version) throw new Error("usage: add-originals.ts <ownerUserId> <version> [--release]");

const GAMES = [
  {
    slug: "lantern-dive",
    title: "Lantern Dive",
    tagline: "Steer Pip down a drowned trench. Your light is your life.",
    description:
      "Pip the seal pup dives a trench that never ends, steering with one finger. The lantern burns down as you go: chain pearls to keep it lit, skim past hazards for a little extra, and watch the zones change from kelp shelf to wreck field, lantern ruins and the abyss.\n\nDaily dive with a shared seed, record depth marked on the wall, and ambient music that darkens as you sink.",
    tags: ["arcade", "endless", "browser", "one-touch"],
  },
  {
    slug: "tidepool-merge",
    title: "Tidepool Merge",
    tagline: "Slide, merge and outlast the tide.",
    description:
      "A sliding merge puzzle with a tide. Every few moves the tide sweeps a line of the pool, so plan around it. Thirty hand-tuned Tide Charts with three-star goals, a daily pool, and an endless mode where sand, rocks and a quickening tide build the pressure.\n\nUndo, combo callouts and a showcase for every new big piece.",
    tags: ["puzzle", "merge", "browser", "daily"],
  },
  {
    slug: "reef-wardens",
    title: "Reef Wardens",
    tagline: "Grow living coral to hold the Heart of the reef.",
    description:
      "Tower defense where the towers grow. Plant needle, brain, fan and lantern coral, feed them as they fight and fuse two grown corals into something stronger. The tide opens and closes a second channel each wave, Oil Rays hide until lantern light finds them, and every boss leaves a relic to choose.\n\nThree maps of fifteen waves, then endless.",
    tags: ["strategy", "tower-defense", "browser"],
  },
];

const root = path.resolve(__dirname, "..", "..", "games", "dist");

async function main() {
  const owner = await db.user.findUniqueOrThrow({ where: { id: ownerId } });
  await ensureStorage();

  for (const g of GAMES) {
    let game = await db.game.findUnique({ where: { slug: g.slug } });
    if (!game) {
      game = await db.game.create({
        data: {
          slug: g.slug, title: g.title, tagline: g.tagline, description: g.description,
          aiTools: JSON.stringify(["Claude", "GPT"]), tags: JSON.stringify(g.tags),
          coverUrl: `art:card-${g.slug}`,
          visibility: "POD", ownerId: owner.id,
        },
      });
      await db.activity.create({ data: { actorId: owner.id, gameId: game.id, kind: "game.created", summary: `created ${game.title}` } });
      console.log(`created ${g.slug}`);
    }

    const existing = await db.build.findFirst({ where: { gameId: game.id, version } });
    if (release) {
      if (!existing) { console.log(`${g.slug}: no v${version} build`); continue; }
      if (existing.scanStatus !== "CLEAN") { console.log(`${g.slug}: v${version} is ${existing.scanStatus}, not releasing`); continue; }
      const now = new Date();
      await db.$transaction([
        db.build.update({ where: { id: existing.id }, data: { approvedAt: now, approvedById: owner.id } }),
        db.game.update({ where: { id: game.id }, data: { status: "PUBLISHED", releasedBuildId: existing.id, pendingBuildId: null, reviewRequestedAt: null, reviewNote: "" } }),
      ]);
      await db.activity.create({ data: { actorId: owner.id, gameId: game.id, kind: "game.published", summary: `released v${version} of ${game.title}` } });
      console.log(`${g.slug}: released v${version}`);
      continue;
    }
    if (existing) { console.log(`${g.slug}: v${version} already uploaded (${existing.scanStatus})`); continue; }

    // Zip dist/<slug> with forward-slash entry names, straight into quarantine.
    const abs = path.join(QUARANTINE_DIR, `${randomUUID()}.bin`);
    execFileSync("python", ["-c", [
      "import sys, os, zipfile",
      "src, out = sys.argv[1], sys.argv[2]",
      "z = zipfile.ZipFile(out, 'x', zipfile.ZIP_DEFLATED)",
      "for d, _, fs in os.walk(src):",
      "    for f in sorted(fs):",
      "        p = os.path.join(d, f); z.write(p, os.path.relpath(p, src).replace(os.sep, '/'))",
      "z.close()",
    ].join("\n"), path.join(root, g.slug), abs]);
    const bytes = await readFile(abs);
    const build = await db.build.create({
      data: {
        gameId: game.id, version, notes: process.env.NOTES || "Browser build (HTML5). Play it right on The Reef.",
        fileName: `${g.slug}-${version}-web.zip`, sizeBytes: (await stat(abs)).size,
        sha256: createHash("sha256").update(bytes).digest("hex"),
        storagePath: storageKey("quarantine", abs), uploaderId: owner.id,
        steps: { create: SCAN_STEPS.map((name, order) => ({ name, order })) },
      },
    });
    await db.activity.create({ data: { actorId: owner.id, gameId: game.id, kind: "build.uploaded", summary: `uploaded v${version} (scanning)` } });
    console.log(`${g.slug}: queued v${version} (${build.id})`);
  }
}

main().finally(() => db.$disconnect());
