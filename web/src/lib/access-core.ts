// Key hashing, shared by the app and scripts (no server-only import).
import { createHash } from "node:crypto";

export function normalizeKey(code: string) {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function hashKey(code: string) {
  return createHash("sha256").update(normalizeKey(code)).digest("hex");
}
