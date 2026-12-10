import path from "node:path";
import { mkdir } from "node:fs/promises";

export const STORAGE_DIR = path.resolve(process.env.STORAGE_DIR ?? "./storage");
export const QUARANTINE_DIR = path.join(STORAGE_DIR, "quarantine");
export const CLEAN_DIR = path.join(STORAGE_DIR, "clean");

export async function ensureStorage() {
  await mkdir(QUARANTINE_DIR, { recursive: true });
  await mkdir(CLEAN_DIR, { recursive: true });
}

/** Platform-independent storage key ("quarantine/abc.bin"), safe to share between Windows and Linux. */
export function storageKey(area: "quarantine" | "clean", fileName: string) {
  return path.posix.join(area, path.basename(fileName));
}

/** Resolve a DB storage key, refusing anything that escapes STORAGE_DIR. Accepts legacy backslash keys. */
export function resolveStored(key: string) {
  const parts = key.split(/[\\/]+/).filter(Boolean);
  const abs = path.resolve(STORAGE_DIR, ...parts);
  if (!abs.startsWith(STORAGE_DIR + path.sep)) throw new Error("Invalid storage path");
  return abs;
}

/** Keep only a safe display file name. */
export function safeFileName(name: string) {
  const base = path.basename(name).replace(/[^\w.\- ]+/g, "_").slice(0, 120);
  return base || "upload.bin";
}
