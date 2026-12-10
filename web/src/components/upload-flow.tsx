"use client";
// Steps: details -> files -> scan -> publish (GPT keyframe 05).
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { publishGame } from "@/app/actions";
import { Icon } from "@/components/icons";
import { fmtBytes, ScanBadge } from "@/components/ui";
import { SCAN_STEP_LABEL, type ScanStepName } from "@/lib/domain";

type Status = {
  scanStatus: string;
  sha256: string;
  steps: { name: string; status: string; detail: string }[];
  findings: { severity: string; rule: string; path: string; detail: string; engine: string }[];
};

const STEPS = ["Details", "Files", "Scan", "Publish"];

export function UploadFlow({ game, lastVersion, canPublish, directRelease, maxMb }: {
  game: { id: string; slug: string; title: string; team: string; status: string };
  lastVersion: string | null;
  canPublish: boolean;
  /** Site admins skip manual review. */
  directRelease: boolean;
  maxMb: number;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [version, setVersion] = useState(bump(lastVersion));
  const [notes, setNotes] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [buildId, setBuildId] = useState<string | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  // Outcome of publishing *this* upload (not the game's overall status).
  const [published, setPublished] = useState<"live" | "review" | null>(null);
  const xhr = useRef<XMLHttpRequest | null>(null);

  const stage = !buildId ? 1 : status?.scanStatus === "CLEAN" ? 3 : 2;
  const done = status && ["CLEAN", "QUARANTINED", "ERROR"].includes(status.scanStatus);

  useEffect(() => {
    if (!buildId || done) return;
    const t = setInterval(async () => {
      const r = await fetch(`/api/builds/${buildId}/status`, { cache: "no-store" });
      if (r.ok) setStatus(await r.json());
    }, 1200);
    return () => clearInterval(t);
  }, [buildId, done]);

  function upload() {
    if (!file) return;
    if (file.size > maxMb * 1048576) return setError(`Max upload size is ${maxMb} MB`);
    setError(null);
    const q = new URLSearchParams({ version, fileName: file.name, notes });
    const req = new XMLHttpRequest();
    xhr.current = req;
    req.open("PUT", `/api/games/${game.id}/builds?${q}`);
    req.setRequestHeader("Content-Type", "application/octet-stream");
    req.upload.onprogress = (e) => e.lengthComputable && setProgress(Math.round((e.loaded / e.total) * 100));
    req.onload = () => {
      setProgress(null);
      let body: { buildId?: string; error?: string } = {};
      try { body = JSON.parse(req.responseText); } catch {}
      if (req.status === 201 && body.buildId) setBuildId(body.buildId);
      else setError(body.error ?? `Upload failed (${req.status})`);
    };
    req.onerror = () => { setProgress(null); setError("Network error during upload"); };
    req.send(file);
  }

  return (
    <div>
      <ol className="mb-6 grid grid-cols-4 border-b border-line" aria-label="Publish steps">
        {STEPS.map((s, i) => (
          <li key={s} aria-current={i === stage ? "step" : undefined}
            className={`flex items-center gap-2 pb-3 text-sm sm:text-base ${i === stage ? "border-b-2 border-accent text-accent" : i < stage ? "text-text" : "text-muted"}`}>
            <span className={`mono inline-flex size-6 items-center justify-center rounded-full border text-xs ${i === stage ? "border-accent bg-accent text-on-accent" : "border-line-control"}`}>
              {i < stage ? <Icon name="check" size={12} /> : i + 1}
            </span>
            <span className="max-sm:hidden">{s}</span>
          </li>
        ))}
      </ol>

      <div className="grid gap-5 lg:grid-cols-[1.65fr_.9fr]">
        {!buildId ? (
          <section className="card card-pad">
            <h2>Files</h2>
            <p className="mt-1 text-sm text-muted">Upload a .zip of your game (or a single file). It goes straight into quarantine for scanning.</p>
            {error ? <p role="alert" className="mt-4 rounded-[var(--radius-control)] bg-danger-bg px-3 py-2 text-sm text-danger">{error}</p> : null}
            <label className="mt-5 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[var(--radius-card)] border-2 border-dashed border-line-control px-6 py-10 text-center hover:bg-surface-2">
              <Icon name="upload" size={28} className="text-accent" />
              <span className="font-semibold">{file ? file.name : "Choose a build archive"}</span>
              <span className="mono text-xs text-muted">{file ? fmtBytes(file.size) : `.zip preferred · up to ${maxMb} MB`}</span>
              <input type="file" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </label>
            <div className="mt-5 grid gap-4 sm:grid-cols-[160px_1fr]">
              <div className="field"><label htmlFor="ver">Version</label><input id="ver" className="input mono" value={version} onChange={(e) => setVersion(e.target.value)} maxLength={32} /></div>
              <div className="field"><label htmlFor="notes">Release notes</label><input id="notes" className="input" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={4000} placeholder="What changed?" /></div>
            </div>
            {progress != null ? (
              <div className="mt-5" role="status">
                <div className="h-2 overflow-hidden rounded-full bg-surface-3"><div className="h-full bg-accent transition-all" style={{ width: `${progress}%` }} /></div>
                <p className="mono mt-1 text-xs text-muted">Uploading… {progress}%</p>
              </div>
            ) : null}
            <div className="mt-6 flex gap-3">
              <button className="btn btn-primary" disabled={!file || !version || progress != null} onClick={upload}><Icon name="shield" /> Upload &amp; scan</button>
              {progress != null ? <button className="btn" onClick={() => xhr.current?.abort()}>Cancel</button> : null}
            </div>
          </section>
        ) : (
          <ScanPipeline status={status} />
        )}

        <aside className="space-y-5">
          <section className="card card-pad">
            <h2>Release artifact</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Game</dt><dd className="font-semibold">{game.title}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Team</dt><dd>{game.team}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Version</dt><dd className="mono">v{version}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Size</dt><dd>{file ? fmtBytes(file.size) : "—"}</dd></div>
            </dl>
            {status?.sha256 ? <p className="mono mt-4 border-t border-line pt-4 text-xs break-all text-muted">{status.sha256}</p> : null}
          </section>

          {status?.scanStatus === "CLEAN" ? (
            <section className="card card-pad">
              <h2>Publish</h2>
              {published === "live" ? (
                <p className="mt-2 text-success">Live in the store. This version is now the download.</p>
              ) : published === "review" ? (
                <p className="mt-2 text-sm text-muted">Sent for review. A Reef admin checks every release by hand; it goes live as soon as they approve it.</p>
              ) : canPublish ? (
                <>
                  <p className="mt-2 text-sm text-muted">
                    The build is Clean. {directRelease
                      ? <>Publishing makes v{version} the release and {game.title} visible in Discover.</>
                      : <>Publishing sends v{version} to a Reef admin for manual approval before it appears in Discover.</>}
                  </p>
                  <button className="btn btn-primary mt-4" onClick={async () => {
                    if (!buildId) return;
                    const r = await publishGame(game.id, buildId);
                    if (r.error) setError(r.error); else setPublished(r.pendingReview ? "review" : "live");
                  }}><Icon name="check" /> {directRelease ? "Publish to The Pod" : "Request release"}</button>
                  {error ? <p role="alert" className="mt-3 text-sm text-danger">{error}</p> : null}
                </>
              ) : (
                <p className="mt-2 text-sm text-muted">Clean. A project admin can publish it.</p>
              )}
              <Link href={`/games/${game.slug}`} className="link mt-4 inline-block text-sm">Open game page</Link>
            </section>
          ) : null}
        </aside>
      </div>
    </div>
  );
}

function ScanPipeline({ status }: { status: Status | null }) {
  const v = status?.scanStatus ?? "QUEUED";
  const blocking = status?.findings.filter((f) => f.severity === "MALICIOUS" || f.severity === "POLICY") ?? [];
  return (
    <section className="card card-pad" aria-labelledby="pipe-h">
      <div className="flex items-start justify-between gap-3">
        <h2 id="pipe-h">Security scan</h2>
        <ScanBadge status={v} />
      </div>
      <p className="mt-1 text-muted">Checks run against the exact archive you uploaded.</p>
      <ol className="relative mt-6 space-y-5 before:absolute before:bottom-3 before:left-[13px] before:top-3 before:w-px before:bg-line" aria-live="polite">
        <PipeRow label="Queued" status={v === "QUEUED" ? "RUNNING" : "PASSED"} detail={v === "QUEUED" ? "Waiting for a scan worker" : "Received by scan worker"} n={0} />
        {(status?.steps ?? []).map((s, i) => (
          <PipeRow key={s.name} label={SCAN_STEP_LABEL[s.name as ScanStepName] ?? s.name} status={s.status} detail={s.detail} n={i + 1} />
        ))}
        <PipeRow label="Verdict" n={7}
          status={v === "CLEAN" ? "PASSED" : v === "QUARANTINED" ? "FAILED" : v === "ERROR" ? "ERROR" : "PENDING"}
          detail={v === "CLEAN" ? "Clean: downloads unlocked" : v === "QUARANTINED" ? "Quarantined: this file will never be served" : v === "ERROR" ? "An engine failed; the build stays locked" : "Waiting"} />
      </ol>
      {blocking.length ? (
        <div className="mt-6 rounded-[var(--radius-control)] bg-danger-bg p-4 text-sm text-danger">
          <p className="font-semibold">Why it was quarantined</p>
          <ul className="mt-2 space-y-1">
            {blocking.map((f, i) => <li key={i}><span className="mono">{f.rule}</span>{f.path ? <> in <span className="mono">{f.path}</span></> : null}: {f.detail}</li>)}
          </ul>
        </div>
      ) : v !== "CLEAN" ? (
        <p className="mt-6 rounded-[var(--radius-control)] bg-warning-bg px-4 py-3 text-sm text-warning">Publishing stays locked until this build receives a Clean verdict.</p>
      ) : null}
    </section>
  );
}

function PipeRow({ label, status, detail, n }: { label: string; status: string; detail: string; n: number }) {
  const map: Record<string, { cls: string; text: string; icon: "check" | "clock" | "stop" | "x" | null }> = {
    PASSED: { cls: "border-success text-success bg-success-bg", text: "Complete", icon: "check" },
    RUNNING: { cls: "border-warning text-warning bg-warning-bg animate-pulse", text: "Running", icon: "clock" },
    FAILED: { cls: "border-danger text-danger bg-danger-bg", text: "Flagged", icon: "stop" },
    ERROR: { cls: "border-warning text-warning bg-warning-bg", text: "Error", icon: "x" },
    SKIPPED: { cls: "border-line-control text-muted bg-surface-1", text: "Not run", icon: "x" },
    PENDING: { cls: "border-line-control text-muted bg-surface-1", text: "Waiting", icon: null },
  };
  const s = map[status] ?? map.PENDING;
  return (
    <li className="relative flex gap-4">
      <span className={`mono z-10 inline-flex size-7 shrink-0 items-center justify-center rounded-full border text-xs ${s.cls}`}>
        {s.icon ? <Icon name={s.icon} size={13} /> : n}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex justify-between gap-3">
          <p className="font-semibold">{label}</p>
          <span className="mono text-xs text-muted">{s.text}</span>
        </div>
        <p className="mono mt-0.5 text-xs text-muted break-all">{detail || "—"}</p>
      </div>
    </li>
  );
}

function bump(v: string | null) {
  if (!v) return "0.1.0";
  const m = v.match(/^(\d+)\.(\d+)\.(\d+)$/);
  return m ? `${m[1]}.${m[2]}.${Number(m[3]) + 1}` : v;
}
