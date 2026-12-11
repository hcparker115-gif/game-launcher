"use client";
import { useState, useTransition } from "react";
import { deleteBuild, publishGame } from "@/app/actions";
import { Icon } from "@/components/icons";

/** Publish/promote a specific clean build to be the game's release. */
export function PublishButton({
  gameId,
  buildId,
  disabledReason,
  label = "Publish to The Pod",
  small = true,
  rollback = false,
}: {
  gameId: string;
  buildId: string | null;
  disabledReason: string | null;
  label?: string;
  small?: boolean;
  /** An older build than the live one: ask why before rolling back. */
  rollback?: boolean;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const reason = disabledReason ?? (buildId ? null : "No clean build yet.");
  if (sent) return <span className="pill badge-pending">Sent for admin review</span>;
  return (
    <span className="flex flex-wrap items-center gap-2">
      {reason || error ? <span className="text-xs text-warning">{error ?? reason}</span> : null}
      <button
        className={`btn ${small ? "btn-sm" : ""} btn-primary`}
        disabled={!!reason || pending}
        onClick={() =>
          start(async () => {
            if (!buildId) return;
            let why: string | undefined;
            if (rollback) {
              const answer = window.prompt("Rolling back to an older build. Why? Followers see this in their feed.");
              if (answer === null) return;
              why = answer.trim() || "Rolled back to an earlier build.";
            }
            const r = await publishGame(gameId, buildId, why);
            if (r.error) setError(r.error);
            else if (r.pendingReview) setSent(true);
          })
        }
      >
        <Icon name="check" size={14} /> {pending ? "Sending…" : label}
      </button>
    </span>
  );
}

/** Confirmed removal of a build (owner/admin). */
export function RemoveBuildButton({ buildId, version, isRelease }: { buildId: string; version: string; isRelease: boolean }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="flex items-center gap-2">
      {error ? <span className="text-xs text-danger">{error}</span> : null}
      <button
        className="btn btn-sm"
        disabled={pending}
        onClick={() => {
          const msg = isRelease
            ? `Remove v${version}? It is the current release, so the game goes back to Draft until you pick another release.`
            : `Remove v${version}? The file and its scan report are deleted.`;
          if (!window.confirm(msg)) return;
          start(async () => {
            try {
              await deleteBuild(buildId);
            } catch (e) {
              setError(e instanceof Error ? e.message : "Could not remove build.");
            }
          });
        }}
      >
        {pending ? "Removing…" : "Remove"}
      </button>
    </span>
  );
}
