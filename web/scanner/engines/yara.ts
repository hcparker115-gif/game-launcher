// YARA via the yara CLI over the unpacked tree.
import { spawn } from "node:child_process";
import path from "node:path";
import { EngineUnavailable, type Finding, type Severity, type StepResult } from "./types";

// Rules opt into severity via a meta field: severity = "MALICIOUS" | "WARN" | ...
function run(args: string[]): Promise<{ code: number; out: string; err: string }> {
  return new Promise((resolve, reject) => {
    const bin = process.env.YARA_BIN ?? "yara";
    const p = spawn(bin, args, { windowsHide: true });
    let out = "";
    let err = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (err += d));
    p.on("error", (e: NodeJS.ErrnoException) => reject(e.code === "ENOENT" ? new EngineUnavailable(`${bin} not installed`) : e));
    p.on("close", (code) => resolve({ code: code ?? 1, out, err }));
  });
}

export async function yaraScan(target: string, root: string): Promise<StepResult> {
  const rules = path.resolve(process.env.YARA_RULES ?? "./scanner/rules/index.yar");
  // -r recurse, -w no warnings, -m print metadata, -N don't follow symlinks
  const { code, out, err } = await run(["-r", "-w", "-m", "-N", "-p", "4", rules, target]);

  const findings: Finding[] = [];
  // Line format: RuleName [meta1="x",severity="MALICIOUS"] /path/to/file
  for (const line of out.split(/\r?\n/)) {
    const m = line.match(/^(\S+) \[(.*)\] (.+)$/);
    if (!m) continue;
    const [, rule, meta, file] = m;
    const sev = (meta.match(/severity="(\w+)"/)?.[1] ?? "WARN") as Severity;
    const desc = meta.match(/description="([^"]*)"/)?.[1] ?? "";
    findings.push({ engine: "yara", severity: sev, rule, path: path.relative(root, file) || path.basename(file), detail: desc });
  }
  const bad = findings.filter((f) => f.severity === "MALICIOUS" || f.severity === "POLICY");
  // A non-zero exit means YARA didn't finish: keep any matches, but never call it a pass.
  if (code !== 0) {
    return { status: bad.length ? "FAILED" : "ERROR", detail: `yara exited ${code}: ${err.trim().slice(0, 300)}`, findings };
  }
  return {
    status: bad.length ? "FAILED" : "PASSED",
    detail: findings.length ? `${findings.length} rule match(es)` : "No rules matched",
    findings,
  };
}
