// Optional sandbox detonation. Point SANDBOX_URL at a small bridge service in
// front of CAPE / Cuckoo / a commercial sandbox that implements:
//   POST {SANDBOX_URL}/analyze   body: raw file, header X-File-Name
//   200 -> { verdict: "clean" | "suspicious" | "malicious", score: number, signatures: string[] }
import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import type { Finding, StepResult } from "./types";

export async function sandboxScan(file: string, displayName: string): Promise<StepResult> {
  const base = process.env.SANDBOX_URL;
  if (!base) return { status: "SKIPPED", detail: "No sandbox configured", findings: [] };

  const res = await fetch(`${base.replace(/\/$/, "")}/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/octet-stream", "X-File-Name": displayName },
    body: Readable.toWeb(createReadStream(file)) as ReadableStream,
    // @ts-expect-error -- Node fetch needs duplex for streamed bodies
    duplex: "half",
    signal: AbortSignal.timeout(30 * 60_000),
  });
  if (!res.ok) return { status: "ERROR", detail: `Sandbox HTTP ${res.status}`, findings: [] };
  let r: { verdict: string; score?: number; signatures?: string[] };
  try {
    r = (await res.json()) as typeof r;
  } catch {
    return { status: "ERROR", detail: "Sandbox returned invalid JSON", findings: [] };
  }
  // Only the three documented verdicts count; anything else is an engine error, not a pass.
  if (!["clean", "suspicious", "malicious"].includes(r?.verdict)) {
    return { status: "ERROR", detail: `Sandbox returned unknown verdict ${JSON.stringify(r?.verdict)}`, findings: [] };
  }
  if (r.signatures && !(Array.isArray(r.signatures) && r.signatures.every((s) => typeof s === "string"))) r.signatures = [];

  const sev = r.verdict === "malicious" ? "MALICIOUS" : r.verdict === "suspicious" ? "WARN" : null;
  const findings: Finding[] = sev
    ? (r.signatures?.length ? r.signatures : [r.verdict]).map((s) => ({ engine: "sandbox", severity: sev, rule: s, path: displayName }))
    : [];
  return {
    status: r.verdict === "malicious" ? "FAILED" : "PASSED",
    detail: `Verdict ${r.verdict}${r.score != null ? `, score ${r.score}` : ""}`,
    findings,
  };
}
