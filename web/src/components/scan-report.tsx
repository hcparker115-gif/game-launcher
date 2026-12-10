import { ArtImage, ArtVideo } from "@/components/art";
import { Icon } from "@/components/icons";
import { fmtDate, ScanBadge } from "@/components/ui";
import { ART_WITH_VIDEO } from "@/lib/art";
import { SCAN_STEP_LABEL, type ScanStepName } from "@/lib/domain";

type Step = { name: string; status: string; detail: string };
type Finding = { id: string; engine: string; severity: string; rule: string; path: string; detail: string };
type Build = {
  version: string; fileName: string; sha256: string; scanStatus: string;
  scanFinishedAt: Date | null; steps: Step[]; findings: Finding[];
};

const STEP_STYLE: Record<string, { icon: "check" | "clock" | "stop" | "x"; cls: string; label: string }> = {
  PASSED: { icon: "check", cls: "text-success", label: "Passed" },
  FAILED: { icon: "stop", cls: "text-danger", label: "Flagged" },
  RUNNING: { icon: "clock", cls: "text-warning", label: "Running" },
  PENDING: { icon: "clock", cls: "text-muted", label: "Waiting" },
  SKIPPED: { icon: "x", cls: "text-muted", label: "Not run" },
  ERROR: { icon: "x", cls: "text-warning", label: "Engine error" },
};

const SEV: Record<string, string> = { MALICIOUS: "badge-quarantined", POLICY: "badge-quarantined", WARN: "badge-pending", INFO: "badge-info" };

export function ScanReport({ build, title = "Security scan report" }: { build: Build | null; title?: string }) {
  if (!build) {
    return (
      <section className="card card-pad">
        <h2>{title}</h2>
        <p className="mt-2 text-muted">No build uploaded yet.</p>
      </section>
    );
  }
  const engines = build.steps.filter((s) => ["clamav", "yara", "heuristics", "sandbox"].includes(s.name));
  const ran = engines.filter((s) => s.status === "PASSED" || s.status === "FAILED");
  const detections = build.findings.filter((f) => f.severity === "MALICIOUS" || f.severity === "POLICY");
  // Count engines that flagged something, not raw finding rows.
  const flaggedEngines = new Set(detections.map((f) => f.engine).filter((e) => engines.some((s) => s.name === e)));
  const partial = build.scanStatus === "CLEAN" && ran.length < engines.length;
  const tone = build.scanStatus === "CLEAN" ? "var(--scan-clean)" : build.scanStatus === "QUARANTINED" ? "var(--scan-quarantined)" : "var(--scan-pending)";

  const verdictArt = build.scanStatus === "CLEAN" ? "scan-clean-backdrop" : build.scanStatus === "QUARANTINED" ? "quarantine-backdrop" : null;

  return (
    <section className="card overflow-hidden border-t-[3px]" style={{ borderTopColor: tone }} aria-label={title}>
      {verdictArt ? (
        <div className="relative aspect-[16/6] overflow-hidden">
          <ArtImage id={verdictArt} sizes="(min-width: 1024px) 420px, 100vw" position="80% 48%" />
          {ART_WITH_VIDEO.has(verdictArt) ? <ArtVideo id={verdictArt} position="80% 48%" /> : null}
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(16_25_37/.96)_0%,rgb(16_25_37/.55)_45%,rgb(16_25_37/0)_75%)]" />
          <p className="display silver absolute bottom-3 left-5 text-2xl">{build.scanStatus === "CLEAN" ? "Scan passed" : "Quarantined"}</p>
        </div>
      ) : null}
      <div className="card-pad">
      <div className="flex items-start justify-between gap-3">
        <h2>{title}</h2>
        <ScanBadge status={build.scanStatus} />
      </div>
      <p className="mt-2 text-muted">
        {build.scanStatus === "CLEAN" && (detections.length ? "" : "No detections in this build.")}
        {build.scanStatus === "QUARANTINED" && "This build was blocked. Downloads are locked until the owner removes it."}
        {(build.scanStatus === "QUEUED" || build.scanStatus === "SCANNING") && "Scan in progress. Downloads unlock on a Clean verdict."}
        {build.scanStatus === "ERROR" && "A scan engine failed, so this build stays locked until it is rescanned."}
      </p>
      {partial ? (
        <p className="mt-3 rounded-[var(--radius-control)] bg-warning-bg px-3 py-2 text-xs text-warning">
          Partial scan: {engines.length - ran.length} engine(s) were not available when this build was checked.
        </p>
      ) : null}

      <dl className="mt-5 space-y-3 text-sm">
        <div className="flex justify-between gap-4"><dt className="text-muted">Artifact</dt><dd className="text-right">{build.fileName} · v{build.version}</dd></div>
        <div className="flex justify-between gap-4"><dt className="text-muted">Engines</dt><dd className="text-right font-semibold">{flaggedEngines.size} / {ran.length} flagged</dd></div>
        <div className="flex justify-between gap-4"><dt className="text-muted">Completed</dt><dd className="mono text-right text-xs">{build.scanFinishedAt ? fmtDate(build.scanFinishedAt) : "—"}</dd></div>
      </dl>
      <div className="mt-5 border-t border-line pt-4">
        <p className="mono text-xs text-muted">SHA-256</p>
        <p className="mono mt-1 text-xs break-all">{build.sha256}</p>
      </div>

      <details className="mt-5 group" open={build.scanStatus === "QUARANTINED"}>
        <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
          <Icon name="arrow" size={14} className="transition-transform group-open:rotate-90" /> View scan results
        </summary>
        <ol className="mt-4 space-y-3">
          {build.steps.map((s) => {
            const st = STEP_STYLE[s.status] ?? STEP_STYLE.PENDING;
            return (
              <li key={s.name} className="flex gap-3 text-sm">
                <Icon name={st.icon} size={16} className={`mt-0.5 shrink-0 ${st.cls}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-2">
                    <span className="font-semibold">{SCAN_STEP_LABEL[s.name as ScanStepName] ?? s.name}</span>
                    <span className={`mono text-xs ${st.cls}`}>{st.label}</span>
                  </div>
                  {s.detail ? <p className="mono mt-0.5 text-xs text-muted break-all">{s.detail}</p> : null}
                </div>
              </li>
            );
          })}
        </ol>
        {build.findings.length ? (
          <ul className="mt-5 space-y-2">
            {build.findings.map((f) => (
              <li key={f.id} className="rounded-[var(--radius-control)] border border-line p-3 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`pill ${SEV[f.severity] ?? ""}`}>{f.severity}</span>
                  <span className="mono">{f.rule}</span>
                </div>
                {f.path ? <p className="mono mt-1.5 text-muted break-all">{f.path}</p> : null}
                {f.detail ? <p className="mt-1">{f.detail}</p> : null}
              </li>
            ))}
          </ul>
        ) : null}
      </details>
      </div>
    </section>
  );
}
