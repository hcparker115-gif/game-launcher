// Safe archive unpacking + file-type audit.
// Defends against zip-slip, zip bombs, absurd entry counts, and deep nesting,
// and flags disguised or disallowed executable types.
import { createWriteStream } from "node:fs";
import { mkdir, open, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { Transform } from "node:stream";
import yauzl from "yauzl";
import type { Finding } from "./types";

const LIMITS = {
  maxEntries: 20_000,
  maxTotalBytes: Number(process.env.SCAN_MAX_UNPACKED_MB ?? "4096") * 1024 * 1024,
  maxRatio: 200, // per-entry compression ratio above this = bomb
  maxDepth: 3,
};

// Windows types with no legitimate place in a game upload.
const DISALLOWED_EXT = new Set([".scr", ".pif", ".hta", ".lnk", ".vbs", ".vbe", ".jse", ".wsf", ".wsh", ".cpl", ".msc", ".reg", ".url", ".com"]);
// Allowed but called out on the report.
const SCRIPT_EXT = new Set([".bat", ".cmd", ".ps1", ".psm1", ".sh", ".command", ".msi", ".jar"]);
const EXE_EXT = new Set([".exe", ".dll", ".sys", ".so", ".dylib", ".bin", ".x86_64", ".app", ""]);
const ARCHIVE_UNSUPPORTED = new Set([".rar", ".7z", ".tar", ".gz", ".tgz", ".xz", ".bz2", ".cab", ".iso"]);

type Magic = "zip" | "pe" | "elf" | "macho" | "rar" | "7z" | "gzip" | "other";

export async function sniff(file: string): Promise<Magic> {
  const fh = await open(file, "r");
  try {
    const buf = Buffer.alloc(8);
    await fh.read(buf, 0, 8, 0);
    if (buf[0] === 0x50 && buf[1] === 0x4b && (buf[2] === 3 || buf[2] === 5 || buf[2] === 7)) return "zip";
    if (buf[0] === 0x4d && buf[1] === 0x5a) return "pe";
    if (buf.subarray(0, 4).equals(Buffer.from([0x7f, 0x45, 0x4c, 0x46]))) return "elf";
    const m = buf.readUInt32BE(0);
    if ([0xfeedface, 0xfeedfacf, 0xcefaedfe, 0xcffaedfe, 0xcafebabe].includes(m)) return "macho";
    if (buf.subarray(0, 4).toString("latin1") === "Rar!") return "rar";
    if (buf.subarray(0, 6).equals(Buffer.from([0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c]))) return "7z";
    if (buf[0] === 0x1f && buf[1] === 0x8b) return "gzip";
    return "other";
  } finally {
    await fh.close();
  }
}

function auditName(rel: string, magic: Magic, findings: Finding[]) {
  const base = path.basename(rel).toLowerCase();
  const ext = path.extname(base);
  const isExe = magic === "pe" || magic === "elf" || magic === "macho";

  if (DISALLOWED_EXT.has(ext)) {
    findings.push({ engine: "unpack", severity: "POLICY", rule: "filetype.disallowed", path: rel, detail: `${ext} files aren't allowed in uploads` });
  }
  // invoice.pdf.exe, "readme.txt   .exe", right-to-left override tricks
  if (/\.(pdf|txt|png|jpe?g|gif|docx?|mp[34])\s*\.(exe|scr|bat|cmd|com|js)$/i.test(base) || /[‮‏]/.test(rel)) {
    findings.push({ engine: "unpack", severity: "POLICY", rule: "filetype.disguised_name", path: rel, detail: "Double extension or bidi-override filename" });
  }
  if (isExe && !EXE_EXT.has(ext)) {
    findings.push({ engine: "unpack", severity: "POLICY", rule: "filetype.disguised_executable", path: rel, detail: `Executable content with a ${ext || "missing"} extension` });
  } else if (isExe) {
    findings.push({ engine: "unpack", severity: "INFO", rule: "filetype.executable", path: rel, detail: `${magic.toUpperCase()} executable` });
  }
  if (SCRIPT_EXT.has(ext)) {
    findings.push({ engine: "unpack", severity: "WARN", rule: "filetype.script", path: rel, detail: `Contains a ${ext} script; review before running` });
  }
  if (ARCHIVE_UNSUPPORTED.has(ext) || magic === "rar" || magic === "7z" || magic === "gzip") {
    findings.push({ engine: "unpack", severity: "POLICY", rule: "archive.unsupported", path: rel, detail: "Nested non-zip archives can't be fully inspected; repack as .zip" });
  }
}

function openZip(file: string): Promise<yauzl.ZipFile> {
  return new Promise((res, rej) =>
    yauzl.open(file, { lazyEntries: true, decodeStrings: true, validateEntrySizes: true, strictFileNames: false }, (e, z) => (e || !z ? rej(e) : res(z))),
  );
}

type State = { entries: number; bytes: number; findings: Finding[]; nestedRoot: string; nestedCount: number };

async function extractZip(file: string, outDir: string, relBase: string, depth: number, st: State) {
  const zip = await openZip(file);
  const nested: { abs: string; rel: string }[] = [];
  // Case-insensitive, normalized: two entries that land on the same path would
  // let the second hide the first from YARA/heuristics.
  const seen = new Set<string>();

  await new Promise<void>((resolve, reject) => {
    zip.on("error", reject);
    zip.on("end", resolve);
    zip.on("entry", async (entry: yauzl.Entry) => {
      try {
        st.entries++;
        if (st.entries > LIMITS.maxEntries) throw new BombError(`More than ${LIMITS.maxEntries} files`);

        const name = entry.fileName.replace(/\\/g, "/");
        const rel = path.posix.join(relBase, name);
        // zip-slip: absolute paths, drive letters, or .. segments
        if (name.startsWith("/") || /^[a-zA-Z]:/.test(name) || name.split("/").includes("..")) {
          st.findings.push({ engine: "unpack", severity: "MALICIOUS", rule: "archive.path_traversal", path: rel, detail: "Entry tries to write outside the archive" });
          zip.readEntry();
          return;
        }
        if (name.endsWith("/")) {
          await mkdir(path.join(outDir, name), { recursive: true });
          zip.readEntry();
          return;
        }
        const norm = path.posix.normalize(name).replace(/[. ]+$/, "").toLowerCase();
        if (seen.has(norm)) {
          st.findings.push({ engine: "unpack", severity: "POLICY", rule: "archive.duplicate_entry", path: rel, detail: "Two archive entries map to the same file; one would hide the other" });
          zip.readEntry();
          return;
        }
        seen.add(norm);
        if (entry.compressedSize > 0 && entry.uncompressedSize / entry.compressedSize > LIMITS.maxRatio && entry.uncompressedSize > 10 * 1024 * 1024) {
          throw new BombError(`${rel} expands ${Math.round(entry.uncompressedSize / entry.compressedSize)}x`);
        }
        if (st.bytes + entry.uncompressedSize > LIMITS.maxTotalBytes) throw new BombError("Unpacked size over limit");

        const dest = path.join(outDir, name);
        if (!path.resolve(dest).startsWith(path.resolve(outDir) + path.sep)) throw new BombError("Path escape");
        await mkdir(path.dirname(dest), { recursive: true });

        const stream = await new Promise<NodeJS.ReadableStream>((res, rej) => zip.openReadStream(entry, (e, s) => (e || !s ? rej(e) : res(s))));
        // Count real bytes too, in case headers lie.
        const counter = new Transform({
          transform(chunk: Buffer, _e, cb) {
            st.bytes += chunk.length;
            if (st.bytes > LIMITS.maxTotalBytes) return cb(new BombError("Unpacked size over limit"));
            cb(null, chunk);
          },
        });
        // "wx": never overwrite something already extracted (e.g. a file vs. dir collision).
        await pipeline(stream, counter, createWriteStream(dest, { flags: "wx" }));

        const magic = await sniff(dest);
        auditName(rel, magic, st.findings);
        if (magic === "zip" || name.toLowerCase().endsWith(".zip")) nested.push({ abs: dest, rel });
        zip.readEntry();
      } catch (err) {
        zip.close();
        reject(err);
      }
    });
    zip.readEntry();
  });

  for (const n of nested) {
    if (depth + 1 > LIMITS.maxDepth) {
      st.findings.push({ engine: "unpack", severity: "POLICY", rule: "archive.too_deep", path: n.rel, detail: `Archives nested more than ${LIMITS.maxDepth} deep` });
      continue;
    }
    // Nested archives unpack into a separate tree, outside this archive's own namespace.
    const sub = path.join(st.nestedRoot, String(++st.nestedCount));
    await mkdir(sub, { recursive: true });
    await extractZip(n.abs, sub, n.rel + "!", depth + 1, st);
  }
}

class BombError extends Error {}

export type UnpackResult = { root: string; magic: Magic; files: number; bytes: number; findings: Finding[] };

/** Unpacks (if zip) into workDir and audits every file. */
export async function unpackAndAudit(file: string, displayName: string, workDir: string): Promise<UnpackResult> {
  const magic = await sniff(file);
  const st: State = { entries: 0, bytes: 0, findings: [], nestedRoot: path.join(workDir, "nested"), nestedCount: 0 };
  if (magic !== "zip") {
    auditName(displayName, magic, st.findings);
    return { root: file, magic, files: 1, bytes: (await stat(file)).size, findings: st.findings };
  }
  const top = path.join(workDir, "top");
  await mkdir(top, { recursive: true });
  try {
    await extractZip(file, top, "", 0, st);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (/invalid relative path|absolute path|path traversal/i.test(msg)) {
      // yauzl refuses ../ and absolute entries before we see them: that's zip-slip.
      st.findings.push({ engine: "unpack", severity: "MALICIOUS", rule: "archive.path_traversal", detail: msg });
    } else if (e instanceof BombError) {
      st.findings.push({ engine: "unpack", severity: "MALICIOUS", rule: "archive.bomb", detail: e.message });
    } else {
      st.findings.push({ engine: "unpack", severity: "POLICY", rule: "archive.corrupt", detail: e instanceof Error ? e.message : String(e) });
    }
  }
  return { root: workDir, magic, files: st.entries, bytes: st.bytes, findings: st.findings };
}

/** Recursively list files under a dir (or the single file). */
export async function walk(root: string): Promise<string[]> {
  const s = await stat(root);
  if (s.isFile()) return [root];
  const out: string[] = [];
  for (const d of await readdir(root, { withFileTypes: true })) {
    const p = path.join(root, d.name);
    if (d.isDirectory()) out.push(...(await walk(p)));
    else if (d.isFile()) out.push(p);
  }
  return out;
}
