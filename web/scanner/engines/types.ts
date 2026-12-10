// INFO/WARN are shown on the report. POLICY (disallowed but not necessarily
// malware) and MALICIOUS both quarantine the build.
export type Severity = "INFO" | "WARN" | "POLICY" | "MALICIOUS";

export type Finding = {
  engine: string;
  severity: Severity;
  rule: string;
  path?: string;
  detail?: string;
};

export type StepResult = {
  status: "PASSED" | "FAILED" | "SKIPPED" | "ERROR";
  detail: string;
  findings: Finding[];
};

/** Thrown when an engine binary/service isn't available. */
export class EngineUnavailable extends Error {}

export const BLOCKING: Severity[] = ["POLICY", "MALICIOUS"];
