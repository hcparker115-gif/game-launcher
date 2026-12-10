// Shared enums and role logic. The DB stores these as strings (SQLite), so all
// writes go through these types.

export const ROLES = ["VIEWER", "TESTER", "CONTRIBUTOR", "ADMIN", "OWNER"] as const;
export type Role = (typeof ROLES)[number];

/** Roles an access key may grant. OWNER is never grantable. */
export const KEY_ROLES = ["VIEWER", "TESTER", "CONTRIBUTOR", "ADMIN"] as const;
export type KeyRole = (typeof KEY_ROLES)[number];

const RANK: Record<Role, number> = { VIEWER: 0, TESTER: 1, CONTRIBUTOR: 2, ADMIN: 3, OWNER: 4 };

export function roleAtLeast(role: string | null | undefined, min: Role): boolean {
  if (!role || !(role in RANK)) return false;
  return RANK[role as Role] >= RANK[min];
}

export const ROLE_INFO: Record<Role, string> = {
  VIEWER: "See the page, chat and releases",
  TESTER: "Viewer + download test builds and file bugs",
  CONTRIBUTOR: "Tester + upload builds, edit tasks",
  ADMIN: "Contributor + manage members and keys",
  OWNER: "Full control",
};

export const SCAN_STATUSES = ["QUEUED", "SCANNING", "CLEAN", "QUARANTINED", "ERROR"] as const;
export type ScanStatus = (typeof SCAN_STATUSES)[number];

export const SCAN_STEPS = ["hash", "unpack", "clamav", "yara", "heuristics", "sandbox"] as const;
export type ScanStepName = (typeof SCAN_STEPS)[number];

export const SCAN_STEP_LABEL: Record<ScanStepName, string> = {
  hash: "Fingerprint (SHA-256)",
  unpack: "Unpack & file-type audit",
  clamav: "ClamAV antivirus",
  yara: "YARA rules",
  heuristics: "Pod heuristics (token grabbers, miners, droppers)",
  sandbox: "Sandbox behavior",
};

export function parseJsonList(s: string | null | undefined): string[] {
  try {
    const v = JSON.parse(s ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}
