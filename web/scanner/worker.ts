// The Reef scan worker.
//   npm run scanner            -> poll forever
//   npm run scanner -- --once  -> drain the queue and exit
//
// Pipeline per build (all steps always run so the report is complete):
//   hash -> unpack -> clamav -> yara -> heuristics -> sandbox -> verdict
// Fail-closed: any engine ERROR means the build is not CLEAN. Missing engines
// are only tolerated when SCAN_ALLOW_MISSING_ENGINES=true (local dev).
import "dotenv/config";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, rename, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { db } from "../src/lib/db";
import { CLEAN_DIR, ensureStorage, QUARANTINE_DIR, resolveStored, storageKey } from "../src/lib/storage";
import { clamavScan } from "./engines/clamav";
import { heuristicsScan } from "./engines/heuristics";
import { sandboxScan } from "./engines/sandbox";
import { BLOCKING, EngineUnavailable, type Finding, type StepResult } from "./engines/types";
import { unpackAndAudit, walk } from "./engines/unpack";
import { yaraScan } from "./engines/yara";

// Never honored in production, whatever the env says.
const allowMissing = process.env.SCAN_ALLOW_MISSING_ENGINES === "true" && process.env.NODE_ENV !== "production";
const STEP_ORDER = ["hash", "unpack", "clamav", "yara", "heuristics", "sandbox"] as const;
/** Checks that run in-process and never depend on external engines. */
const LOCAL_STEPS = ["hash", "unpack", "heuristics"] as const;
const REQUIRED_STEPS = () =>
  ["hash", "unpack", "clamav", "yara", "heuristics", ...(process.env.SANDBOX_URL ? ["sandbox"] : [])] as string[];
const MAX_ATTEMPTS = 5;
const POLL_MS = 3000;
const RESCAN_DAYS = Number(process.env.RESCAN_DAYS ?? "7");

function log(...a: unknown[]) {
  console.log(new Date().toISOString(), "[scanner]", ...a);
}

async function sha256File(file: string) {
  const h = createHash("sha256");
  for await (const c of createReadStream(file)) h.update(c as Buffer);
  return h.digest("hex");
}

async function step(buildId: string, name: string, fn: () => Promise<StepResult>, allFindings: Finding[], unavailable: Set<string>) {
  await db.scanStep.update({
    where: { buildId_name: { buildId, name } },
    data: { status: "RUNNING", startedAt: new Date(), detail: "" },
  });
  let r: StepResult;
  try {
    r = await fn();
  } catch (e) {
    if (e instanceof EngineUnavailable) {
      // Recorded so an admin override can tell "not installed" apart from a real failure.
      unavailable.add(name);
      r = allowMissing
        ? { status: "SKIPPED", detail: `${e.message} (allowed in dev)`, findings: [] }
        : { status: "ERROR", detail: e.message, findings: [] };
    } else {
      r = { status: "ERROR", detail: e instanceof Error ? e.message : String(e), findings: [] };
    }
  }
  allFindings.push(...r.findings);
  await db.scanStep.update({
    where: { buildId_name: { buildId, name } },
    data: { status: r.status, detail: r.detail.slice(0, 2000), finishedAt: new Date() },
  });
  log(buildId, name, r.status, r.detail);
  return r;
}

export async function scanBuild(buildId: string) {
  const build = await db.build.findUniqueOrThrow({ where: { id: buildId }, include: { game: true } });
  const file = resolveStored(build.storagePath);
  const work = path.join(os.tmpdir(), "pod-scan", `${build.id}-${Date.now()}`);
  const findings: Finding[] = [];
  const results: StepResult[] = [];
  const unavailable = new Set<string>();

  await db.scanFinding.deleteMany({ where: { buildId } });
  await db.scanStep.updateMany({ where: { buildId }, data: { status: "PENDING", detail: "", startedAt: null, finishedAt: null } });

  try {
    results.push(
      await step(build.id, "hash", async () => {
        const h = await sha256File(file);
        if (h !== build.sha256) {
          return { status: "FAILED", detail: "File changed since upload", findings: [{ engine: "hash", severity: "MALICIOUS", rule: "integrity.mismatch", detail: h }] };
        }
        return { status: "PASSED", detail: h, findings: [] };
      }, findings, unavailable),
    );

    let tree = { root: file, files: [file] };
    results.push(
      await step(build.id, "unpack", async () => {
        const u = await unpackAndAudit(file, build.fileName, work);
        tree = { root: u.root, files: await walk(u.root) };
        const blocking = u.findings.filter((f) => BLOCKING.includes(f.severity));
        return {
          status: blocking.length ? "FAILED" : "PASSED",
          detail: `${u.magic} · ${u.files} file(s) · ${(u.bytes / 1048576).toFixed(1)} MB unpacked`,
          findings: u.findings,
        };
      }, findings, unavailable),
    );

    results.push(await step(build.id, "clamav", () => clamavScan(file, build.fileName), findings, unavailable));
    results.push(await step(build.id, "yara", () => yaraScan(tree.root, tree.root), findings, unavailable));
    results.push(await step(build.id, "heuristics", () => heuristicsScan(tree.files, tree.root), findings, unavailable));
    results.push(await step(build.id, "sandbox", () => sandboxScan(file, build.fileName), findings, unavailable));
  } catch (e) {
    // Anything unexpected (e.g. the file vanished) must never fall through to CLEAN.
    log(buildId, "pipeline crashed", e);
    while (results.length < STEP_ORDER.length) results.push({ status: "ERROR", detail: "pipeline crashed", findings: [] });
  } finally {
    await rm(work, { recursive: true, force: true });
  }

  if (findings.length) {
    await db.scanFinding.createMany({
      data: findings.map((f) => ({ buildId, engine: f.engine, severity: f.severity, rule: f.rule, path: f.path ?? "", detail: f.detail ?? "" })),
    });
  }

  // Clean requires an explicit PASS from every required engine. A SKIP only
  // counts in local dev (allowMissing), and such builds never get lastVerifiedAt.
  const byName = new Map<string, StepResult | undefined>(STEP_ORDER.map((n, i) => [n, results[i]]));
  const required = REQUIRED_STEPS();
  const blocked = findings.some((f) => BLOCKING.includes(f.severity));
  const allPassed = required.every((n) => byName.get(n)?.status === "PASSED");
  const devOk = allowMissing && required.every((n) => ["PASSED", "SKIPPED"].includes(byName.get(n)?.status ?? ""));
  // Site-admin override for missing engines: the built-in checks must still pass
  // and nothing may be flagged. Each external engine must have passed, be missing
  // (not installed), or be the optional sandbox with none configured. Any other
  // error (bad reply, crash, timeout) still blocks the build.
  const overrideOk = !!build.scanOverrideAt && LOCAL_STEPS.every((n) => byName.get(n)?.status === "PASSED")
    && STEP_ORDER.filter((n) => !(LOCAL_STEPS as readonly string[]).includes(n)).every((n) => {
      const st = byName.get(n)?.status;
      return st === "PASSED" || (st === "ERROR" && unavailable.has(n)) || (n === "sandbox" && st === "SKIPPED" && !process.env.SANDBOX_URL);
    });
  const verdict = blocked ? "QUARANTINED" : allPassed || devOk || overrideOk ? "CLEAN" : "ERROR";
  // Fail closed: a rescan that errors locks the build too. ERROR builds are retried automatically.

  // Move the file to match the verdict.
  const targetDir = verdict === "CLEAN" ? CLEAN_DIR : QUARANTINE_DIR;
  let storagePath = build.storagePath;
  if (path.dirname(file) !== targetDir) {
    const dest = path.join(targetDir, path.basename(file));
    await rename(file, dest);
    storagePath = storageKey(verdict === "CLEAN" ? "clean" : "quarantine", dest);
  }

  await db.build.update({
    where: { id: buildId },
    data: {
      scanStatus: verdict,
      scanFinishedAt: new Date(),
      storagePath,
      scanAttempts: { increment: 1 },
      ...(verdict === "CLEAN" && allPassed ? { lastVerifiedAt: new Date() } : {}),
    },
  });

  if (verdict === "QUARANTINED") {
    // A published game whose build turns bad gets pulled from the store.
    if (build.game.status === "PUBLISHED" || build.game.releasedBuildId === build.id) {
      await db.game.update({
        where: { id: build.gameId },
        data: { status: "QUARANTINED", ...(build.game.releasedBuildId === build.id ? { releasedBuildId: null } : {}) },
      });
    }
    await db.activity.create({
      data: { actorId: build.uploaderId, gameId: build.gameId, kind: "build.quarantined", summary: `v${build.version} was quarantined by the scanner` },
    });
  } else if (verdict === "CLEAN" && build.scanAttempts === 0) {
    await db.activity.create({
      data: { actorId: build.uploaderId, gameId: build.gameId, kind: "build.clean", summary: `v${build.version} passed every scan` },
    });
  }
  log(buildId, "verdict", verdict);
  return verdict;
}

async function claimNext() {
  const next = await db.build.findFirst({ where: { scanStatus: "QUEUED" }, orderBy: { createdAt: "asc" } });
  if (!next) return null;
  // Atomic claim so multiple workers never scan the same build.
  const claimed = await db.build.updateMany({
    where: { id: next.id, scanStatus: "QUEUED" },
    data: { scanStatus: "SCANNING", scanStartedAt: new Date() },
  });
  return claimed.count ? next.id : null;
}

/**
 * Periodic rescans go back through the normal queue (and its atomic claim), so
 * downloads pause while the build is re-checked and two workers can't race.
 * ERROR builds are retried a few times, e.g. after a ClamAV outage.
 */
async function requeueWork() {
  const stale = new Date(Date.now() - RESCAN_DAYS * 86_400_000);
  const r1 = await db.build.updateMany({
    where: { scanStatus: "CLEAN", OR: [{ lastVerifiedAt: { lt: stale } }, { lastVerifiedAt: null, scanFinishedAt: { lt: stale } }] },
    data: { scanStatus: "QUEUED" },
  });
  const retryAfter = new Date(Date.now() - 10 * 60_000);
  const r2 = await db.build.updateMany({
    where: { scanStatus: "ERROR", scanAttempts: { lt: MAX_ATTEMPTS }, scanFinishedAt: { lt: retryAfter } },
    data: { scanStatus: "QUEUED" },
  });
  if (r1.count || r2.count) log(`requeued ${r1.count} stale clean build(s), ${r2.count} errored build(s)`);
}

async function recoverStuck() {
  // Builds left SCANNING by a crashed worker go back to the queue.
  const cutoff = new Date(Date.now() - 60 * 60_000);
  await db.build.updateMany({ where: { scanStatus: "SCANNING", scanStartedAt: { lt: cutoff } }, data: { scanStatus: "QUEUED" } });
}

async function main() {
  const once = process.argv.includes("--once");
  await ensureStorage();
  await mkdir(path.join(os.tmpdir(), "pod-scan"), { recursive: true });
  log(`started (allowMissingEngines=${allowMissing}, quarantine=${QUARANTINE_DIR})`);
  await recoverStuck();
  let lastRescan = 0;

  for (;;) {
    const id = await claimNext();
    if (id) {
      try {
        await scanBuild(id);
      } catch (e) {
        log(id, "crashed", e);
        await db.build.update({ where: { id }, data: { scanStatus: "ERROR", scanFinishedAt: new Date(), scanAttempts: { increment: 1 } } });
      }
      continue;
    }
    if (once) break;
    if (Date.now() - lastRescan > 5 * 60_000) {
      lastRescan = Date.now();
      await requeueWork().catch((e) => log("requeue failed", e));
    }
    await new Promise((r) => setTimeout(r, POLL_MS));
  }
  await db.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
