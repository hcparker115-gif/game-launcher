// Browser play: a Clean build that is a zip with an index.html at its top runs
// straight from the zip in a sandboxed frame. Nothing is extracted to disk.
//
// The frame's URL carries a short-lived signed token (/play/<build>/<token>/...),
// because the sandboxed document has an opaque origin and gets no cookies.
import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { stat } from "node:fs/promises";
import type { Readable } from "node:stream";
import yauzl from "yauzl";
import { db } from "@/lib/db";
import { getRole, canViewGame } from "@/lib/access";
import { roleAtLeast } from "@/lib/domain";
import { resolveStored } from "@/lib/storage";
import { effectiveRole, isStaff } from "@/lib/staff";

const TOKEN_HOURS = 12;

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET is not set");
  return s;
}

function sign(buildId: string, userId: string, sv: number, exp: number) {
  return createHmac("sha256", secret()).update(`play:${buildId}:${userId}:${sv}:${exp}`).digest("base64url");
}

/** Bound to the build, the user and their session version (a suspension kills it). */
export function playToken(buildId: string, user: { id: string; sessionVersion: number }) {
  const exp = Math.floor(Date.now() / 1000) + TOKEN_HOURS * 3600;
  return `${user.id}.${exp}.${sign(buildId, user.id, user.sessionVersion, exp)}`;
}

/** The user the token was issued to (still active, not banned), or null. */
export async function verifyPlayToken(buildId: string, token: string) {
  const [userId, expS, sig] = token.split(".");
  const exp = Number(expS);
  if (!userId || !sig || !Number.isFinite(exp) || exp < Date.now() / 1000) return null;
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user || user.bannedAt) return null;
  const want = Buffer.from(sign(buildId, userId, user.sessionVersion, exp));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  return { id: user.id, isStaff: isStaff(effectiveRole(user)) };
}

/**
 * The same rules as downloading, minus the daily download count: only Clean
 * builds, nothing from taken-down games, players get the approved release and
 * testers can also run candidates. Re-checked on every file the frame loads.
 */
export async function canPlayBuild(user: { id: string; isStaff: boolean }, buildId: string) {
  const build = await db.build.findUnique({ where: { id: buildId }, include: { game: true } });
  if (!build || build.scanStatus !== "CLEAN") return null;
  if (build.game.takenDownAt && !user.isStaff) return null;
  if (!user.isStaff && !(await canViewGame(user.id, build.game))) return null;
  const isRelease = build.game.status === "PUBLISHED" && build.game.releasedBuildId === build.id && !!build.approvedAt;
  if (!isRelease && !user.isStaff) {
    const role = await getRole(user.id, { gameId: build.gameId });
    if (!roleAtLeast(role?.role, "TESTER")) return null;
  }
  return build;
}

// ---------- Reading files out of the zip ----------

type ZipIndex = { mtimeMs: number; root: string; entries: Map<string, yauzl.Entry> };
const cache = new Map<string, ZipIndex>();

function openZip(file: string): Promise<yauzl.ZipFile> {
  return new Promise((res, rej) =>
    yauzl.open(file, { lazyEntries: true, autoClose: false, decodeStrings: true, validateEntrySizes: true }, (e, z) => (e || !z ? rej(e) : res(z))),
  );
}

async function indexZip(file: string): Promise<ZipIndex | null> {
  const { mtimeMs } = await stat(file);
  const hit = cache.get(file);
  if (hit && hit.mtimeMs === mtimeMs) return hit;
  let zip: yauzl.ZipFile;
  try { zip = await openZip(file); } catch { return null; } // not a zip: download-only
  const entries = new Map<string, yauzl.Entry>();
  await new Promise<void>((res, rej) => {
    zip.on("entry", (e: yauzl.Entry) => {
      const name = e.fileName.replace(/\\/g, "/");
      if (!name.endsWith("/") && !name.split("/").includes("..") && !name.startsWith("/")) entries.set(name, e);
      zip.readEntry();
    });
    zip.on("end", () => res());
    zip.on("error", rej);
    zip.readEntry();
  });
  zip.close();
  // index.html at the top, or inside a single top folder (zips made by right-click > Compress).
  const roots = [...entries.keys()].filter((n) => /^([^/]+\/)?index\.html$/i.test(n)).sort((a, b) => a.length - b.length);
  if (!roots.length) return null;
  const idx = { mtimeMs, root: roots[0].slice(0, roots[0].length - "index.html".length), entries };
  cache.set(file, idx);
  if (cache.size > 64) cache.delete(cache.keys().next().value!);
  return idx;
}

/** True when the build can run in the browser (a zip with index.html). */
export async function isPlayable(storagePath: string) {
  try { return !!(await indexZip(resolveStored(storagePath))); } catch { return false; }
}

const TYPES: Record<string, string> = {
  html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", mjs: "text/javascript; charset=utf-8",
  css: "text/css; charset=utf-8", json: "application/json", wasm: "application/wasm", svg: "image/svg+xml",
  png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", avif: "image/avif", gif: "image/gif", ico: "image/x-icon",
  mp3: "audio/mpeg", ogg: "audio/ogg", wav: "audio/wav", m4a: "audio/mp4", mp4: "video/mp4", webm: "video/webm",
  woff: "font/woff", woff2: "font/woff2", ttf: "font/ttf", otf: "font/otf", txt: "text/plain; charset=utf-8",
  glb: "model/gltf-binary", gltf: "model/gltf+json", bin: "application/octet-stream", pck: "application/octet-stream",
};

export async function openPlayFile(storagePath: string, rel: string): Promise<{ stream: Readable; size: number; type: string } | null> {
  const file = resolveStored(storagePath);
  const idx = await indexZip(file);
  if (!idx) return null;
  const entry = idx.entries.get(idx.root + (rel || "index.html"));
  if (!entry) return null;
  const ext = entry.fileName.split(".").pop()?.toLowerCase() ?? "";
  const type = TYPES[ext];
  if (!type) return null; // unknown types never get served into the page
  const zip = await openZip(file);
  const stream = await new Promise<Readable>((res, rej) => zip.openReadStream(entry, (e, s) => (e || !s ? rej(e) : res(s))));
  stream.on("end", () => zip.close());
  stream.on("error", () => zip.close());
  return { stream, size: entry.uncompressedSize, type };
}

// ---------- Browser preflight ----------

export type Preflight = { ok: boolean; missing: string[]; absolute: string[]; checked: number };

async function readEntry(storagePath: string, rel: string, max = 2 * 1024 * 1024) {
  const f = await openPlayFile(storagePath, rel).catch(() => null);
  if (!f) return null;
  const chunks: Buffer[] = [];
  let n = 0;
  for await (const c of f.stream) {
    n += (c as Buffer).length;
    if (n > max) { f.stream.destroy(); return null; }
    chunks.push(c as Buffer);
  }
  return Buffer.concat(chunks).toString("utf8");
}

/**
 * Static check of a web build, without running any of its code: every file that
 * index.html (and the stylesheets it links) points at must be inside the zip, and
 * nothing may use a site-absolute path ("/assets/x.js"), which breaks under /play/.
 */
export async function preflightBuild(storagePath: string): Promise<Preflight | null> {
  const idx = await indexZip(resolveStored(storagePath)).catch(() => null);
  if (!idx) return null;
  const has = (p: string) => idx.entries.has(idx.root + p);
  const missing = new Set<string>();
  const absolute = new Set<string>();
  let checked = 0;
  const external = /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i;

  function check(ref: string, baseDir: string) {
    const clean = ref.split(/[?#]/)[0].trim();
    if (!clean || external.test(clean)) return null;
    if (clean.startsWith("/")) { absolute.add(clean); return null; }
    const parts: string[] = baseDir ? baseDir.split("/") : [];
    for (const seg of clean.split("/")) {
      if (seg === "." || seg === "") continue;
      if (seg === "..") parts.pop(); else parts.push(decodeURIComponent(seg));
    }
    const p = parts.join("/");
    checked++;
    if (!has(p)) missing.add(p);
    return p;
  }

  const html = await readEntry(storagePath, "index.html");
  if (html == null) return { ok: false, missing: ["index.html"], absolute: [], checked: 0 };
  const css: string[] = [];
  for (const m of html.matchAll(/\s(?:src|href)\s*=\s*["']([^"']+)["']/gi)) {
    const p = check(m[1], "");
    if (p && p.endsWith(".css") && has(p)) css.push(p);
  }
  for (const c of css) {
    const text = await readEntry(storagePath, c);
    const dir = c.includes("/") ? c.slice(0, c.lastIndexOf("/")) : "";
    for (const m of (text ?? "").matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) check(m[1], dir);
  }
  return { ok: !missing.size && !absolute.size, missing: [...missing].slice(0, 20), absolute: [...absolute].slice(0, 20), checked };
}

/** Run the preflight once per build and keep the result on the build. */
export async function ensurePreflight(build: { id: string; storagePath: string; preflight: string; scanStatus: string }): Promise<Preflight | null> {
  if (build.preflight) {
    try { return JSON.parse(build.preflight) as Preflight; } catch { /* re-run */ }
  }
  if (build.scanStatus !== "CLEAN") return null;
  const r = await preflightBuild(build.storagePath);
  if (r) await db.build.update({ where: { id: build.id }, data: { preflight: JSON.stringify(r) } }).catch(() => {});
  return r;
}
