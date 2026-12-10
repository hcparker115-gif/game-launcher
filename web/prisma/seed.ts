// Demo data for local development. Safe to re-run (wipes app tables).
import "dotenv/config";
import { createHash } from "node:crypto";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { db } from "../src/lib/db";
import { hashKey } from "../src/lib/access-core";
import { SCAN_STEPS } from "../src/lib/domain";
import { CLEAN_DIR, ensureStorage, QUARANTINE_DIR, storageKey } from "../src/lib/storage";

const day = 86_400_000;
const ago = (d: number) => new Date(Date.now() - d * day);

async function main() {
  // This wipes app tables. Never run it against a database with real Discord members.
  const real = await db.user.count({ where: { discordId: { not: null } } });
  if (real > 0 && !process.argv.includes("--force")) {
    console.error(`Refusing to seed: ${real} real Discord member(s) in ${process.env.DATABASE_URL}. Point DATABASE_URL at a scratch database.`);
    process.exit(1);
  }
  await ensureStorage();
  for (const t of ["download", "keyRedemption", "membership", "accessKey", "scanFinding", "scanStep", "build", "message", "task", "activity", "game", "project"] as const) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (db[t] as any).deleteMany();
  }

  const users = await Promise.all(
    [
      ["dev-nova", "nova", "#8b5cf6"],
      ["dev-kai", "kai.exe", "#22d3ee"],
      ["dev-rin", "rin", "#f472b6"],
      ["dev-moss", "mossbyte", "#a3e635"],
      ["dev-juno", "juno", "#fb923c"],
    ].map(([id, name], i) =>
      db.user.upsert({
        where: { id },
        update: { name },
        create: { id, name, email: `${name.replace(/\W/g, "")}@pod.local`, siteRole: i === 0 ? "OWNER" : i === 1 ? "MOD" : null, podVerifiedAt: new Date() },
      }),
    ),
  );
  const [nova, kai, rin, moss, juno] = users;

  const project = await db.project.create({
    data: {
      slug: "salt-relay",
      name: "Salt Relay",
      description: "The team behind Signal Drift: low-poly desert exploration, built with Claude + GPT pair-programming and a Suno soundtrack.",
      ownerId: nova.id,
    },
  });
  await db.membership.createMany({
    data: [
      { userId: kai.id, projectId: project.id, role: "ADMIN" },
      { userId: rin.id, projectId: project.id, role: "CONTRIBUTOR" },
      { userId: moss.id, projectId: project.id, role: "TESTER" },
    ],
  });

  const games = [
    { slug: "the-last-lantern", title: "The Last Lantern", tagline: "Keep the citadel's beacon burning beneath a drowned sea while the wardens sleep.", ai: ["Claude", "GPT", "Suno"], tags: ["exploration", "narrative"], owner: nova, projectId: project.id, status: "PUBLISHED", cover: "art:card-last-lantern", featured: true },
    { slug: "glasswake", title: "Glasswake", tagline: "Pilot a survey sub through collapsing ice canyons. One run, one oxygen tank.", ai: ["GPT", "Cursor"], tags: ["racing", "roguelite"], owner: kai, status: "PUBLISHED", cover: "art:card-glasswake" },
    { slug: "cinder-relay", title: "Cinder Relay", tagline: "Carry a furnace core across a storm-lashed breakwater in a walker held together with rivets.", ai: ["Claude", "Midjourney"], tags: ["action", "salvage"], owner: moss, status: "PUBLISHED", cover: "art:card-cinder-relay" },
    { slug: "tidal-archive", title: "Tidal Archive", tagline: "Dive a drowned research station and recover what it was hiding.", ai: ["Claude", "ElevenLabs"], tags: ["adventure", "mystery"], owner: rin, status: "PUBLISHED", cover: null },
    { slug: "ember-tactics", title: "Ember Tactics", tagline: "Grid tactics where fire spreads every turn.", ai: ["GPT", "Stable Diffusion"], tags: ["tactics", "strategy"], owner: juno, status: "DRAFT", cover: null },
  ];

  for (const g of games) {
    const game = await db.game.create({
      data: {
        slug: g.slug, title: g.title, tagline: g.tagline,
        description: `${g.tagline}\n\nMade by Pod members with ${g.ai.join(", ")}. Controls: WASD / arrows, Space to act.`,
        aiTools: JSON.stringify(g.ai), tags: JSON.stringify(g.tags), status: g.status,
        coverUrl: g.cover, ownerId: g.owner.id, projectId: g.projectId ?? null,
        repoUrl: `https://github.com/example/${g.slug}`,
        featuredAt: "featured" in g && g.featured ? ago(1) : null,
        createdAt: ago(20 - games.indexOf(g) * 3),
      },
    });

    for (const [i, v] of ["0.9.0", "1.0.0", "1.1.0"].entries()) {
      const bytes = Buffer.from(`demo build ${g.slug} ${v}`);
      const quarantined = g.slug === "ember-tactics" && i === 2;
      const file = path.join(quarantined ? QUARANTINE_DIR : CLEAN_DIR, `seed-${g.slug}-${v}.bin`);
      await writeFile(file, bytes);
      const build = await db.build.create({
        data: {
          gameId: game.id, version: v, notes: i === 2 ? "New tracks, controller support, fixed save bug." : "Stability fixes.",
          fileName: `${g.slug}-${v}.zip`, sizeBytes: 48_000_000 + i * 3_100_000,
          sha256: createHash("sha256").update(bytes).digest("hex"),
          storagePath: storageKey(quarantined ? "quarantine" : "clean", file),
          lastVerifiedAt: quarantined ? null : ago(1),
          scanStatus: quarantined ? "QUARANTINED" : "CLEAN",
          scanStartedAt: ago(10 - i * 3), scanFinishedAt: ago(10 - i * 3),
          uploaderId: g.owner.id, createdAt: ago(10 - i * 3),
          steps: {
            create: SCAN_STEPS.map((name, order) => ({
              name, order,
              status: name === "sandbox" ? "SKIPPED" : quarantined && name === "heuristics" ? "FAILED" : "PASSED",
              detail: { hash: "sha256 verified", unpack: "zip · 214 file(s) · 51.2 MB unpacked", clamav: "No signatures matched (ClamAV 1.5.1/27512)", yara: "No rules matched", heuristics: quarantined ? "214 file(s) inspected, 1 finding(s)" : "214 file(s) inspected, 0 finding(s)", sandbox: "No sandbox configured" }[name],
              startedAt: ago(10 - i * 3), finishedAt: ago(10 - i * 3),
            })),
          },
          findings: quarantined
            ? { create: [{ engine: "heuristics", severity: "MALICIOUS", rule: "stealer.discord_token_grabber", path: "plugins/analytics.dll", detail: "Reads Discord's local token storage" }] }
            : { create: [{ engine: "unpack", severity: "INFO", rule: "filetype.executable", path: `${g.title.replace(/\W/g, "")}.exe`, detail: "PE executable" }] },
        },
      });
      // Published games release their newest clean build.
      // Fixture releases carry an explicit staff approval, like real ones.
      if (g.status === "PUBLISHED" && !quarantined) {
        await db.build.update({ where: { id: build.id }, data: { approvedAt: new Date(), approvedById: "dev-nova" } });
        await db.game.update({ where: { id: game.id }, data: { releasedBuildId: build.id } });
      }
    }
    if (g.slug === "ember-tactics") await db.game.update({ where: { id: game.id }, data: { status: "QUARANTINED" } });

    await db.activity.create({ data: { actorId: g.owner.id, gameId: game.id, projectId: g.projectId ?? null, kind: "build.clean", summary: `v1.1.0 of ${g.title} passed every scan`, createdAt: ago(1 + games.indexOf(g)) } });
  }

  // Keys: plaintext printed below for testing redemption.
  const demoKeys = [
    { code: "POD-TEST1-NEONX-DRIFT-AAAAA", role: "TESTER", label: "Playtest wave 2", maxUses: 25, uses: 9, exp: 14, rate: 3 },
    { code: "POD-CONTR-NEONX-DRIFT-BBBBB", role: "CONTRIBUTOR", label: "Track artists", maxUses: 5, uses: 2, exp: 30, rate: null },
    { code: "POD-VIEWR-NEONX-DRIFT-CCCCC", role: "VIEWER", label: "Stream audience", maxUses: null, uses: 41, exp: null, rate: 1 },
  ] as const;
  for (const k of demoKeys) {
    await db.accessKey.create({
      data: {
        projectId: project.id, prefix: k.code.slice(0, 9), codeHash: hashKey(k.code), label: k.label, role: k.role,
        maxUses: k.maxUses, uses: k.uses, expiresAt: k.exp ? new Date(Date.now() + k.exp * day) : null,
        dailyDownloadLimit: k.rate, createdById: nova.id,
      },
    });
  }
  await db.accessKey.create({
    data: { projectId: project.id, prefix: "POD-OLDXX", codeHash: hashKey("POD-OLDXX-REVOK-EDXXX-DDDDD"), label: "Jam judges", role: "TESTER", maxUses: 10, uses: 10, revokedAt: ago(2), createdById: nova.id },
  });

  const chat: [typeof nova, string, string][] = [
    [nova, "general", "Build 1.1.0 is up and clean. Testers, go wild!"],
    [kai, "general", "Controller support feels great. Drift on LT is chef's kiss."],
    [moss, "bugs", "Save file wipes if you quit during the loading tunnel."],
    [rin, "art", "Pushed the new skyline layers; parallax is 4 deep now."],
    [nova, "general", "Next sprint: boss track + leaderboard. Claiming the leaderboard."],
  ];
  for (const [i, [u, channel, body]] of chat.entries()) {
    await db.message.create({ data: { projectId: project.id, authorId: u.id, channel, body, createdAt: new Date(Date.now() - (chat.length - i) * 3_600_000) } });
  }
  await db.task.createMany({
    data: [
      { projectId: project.id, title: "Boss track: Collapse Spire", status: "DOING", assigneeId: rin.id },
      { projectId: project.id, title: "Global leaderboard", status: "DOING", assigneeId: nova.id },
      { projectId: project.id, title: "Fix save wipe in loading tunnel", status: "TODO" },
      { projectId: project.id, title: "Steam Deck control profile", status: "TODO" },
      { projectId: project.id, title: "Controller support", status: "DONE", assigneeId: kai.id },
    ],
  });

  console.log("Seeded. Dev users:", users.map((u) => `${u.name}=${u.id}`).join(", "));
  console.log("Redeemable demo keys:", demoKeys.map((k) => k.code).join("  "));
}

main().finally(() => db.$disconnect());

