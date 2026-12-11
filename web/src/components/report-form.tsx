"use client";
import { ActionForm } from "@/components/action-form";
import { createReport } from "@/app/team-actions";

/**
 * Report a problem (or an idea) against one exact build. If the game handed over
 * details (its "Send feedback" button), they're shown here first and only sent if
 * the member leaves them ticked.
 */
export function ReportForm({ buildId, version, context, happened }: { buildId: string; version: string; context?: Record<string, string | number> | null; happened?: string }) {
  const entries = context ? Object.entries(context).slice(0, 20) : [];
  return (
    <ActionForm action={createReport} className="grid gap-3" submit="Send to the team" submitClass="btn btn-sm btn-primary justify-self-start">
      <input type="hidden" name="buildId" value={buildId} />
      <p className="text-sm text-muted">About <strong className="text-text">v{version}</strong>. Only you, the game&apos;s team and Reef staff see this.</p>
      <fieldset className="flex flex-wrap gap-2">
        <legend className="label mb-2">What kind?</legend>
        {(["BUG", "IDEA", "OTHER"] as const).map((k, i) => (
          <label key={k} className="btn btn-sm has-[:checked]:border-[var(--accent)] has-[:checked]:text-accent">
            <input type="radio" name="kind" value={k} defaultChecked={i === 0} className="sr-only" /> {k === "BUG" ? "Something broke" : k === "IDEA" ? "Idea" : "Other"}
          </label>
        ))}
      </fieldset>
      <label className="field text-sm">
        <span className="label">What happened?</span>
        <textarea name="happened" required minLength={10} maxLength={4000} rows={3} className="input" defaultValue={happened} placeholder="e.g. On wave 7 the game froze after I fused two corals." />
      </label>
      <label className="field text-sm">
        <span className="label">What did you expect? (optional)</span>
        <textarea name="expected" maxLength={2000} rows={2} className="input" />
      </label>
      {entries.length ? (
        <div className="rounded-[4px] border border-line p-3 text-sm">
          <label className="flex items-center gap-2 font-semibold">
            <input type="checkbox" name="includeContext" value="1" defaultChecked /> Include these details from the game
          </label>
          <dl className="mono mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs text-muted">
            {entries.map(([k, v]) => <div key={k} className="contents"><dt>{k}</dt><dd className="truncate">{String(v)}</dd></div>)}
          </dl>
          <input type="hidden" name="context" value={JSON.stringify(Object.fromEntries(entries))} />
        </div>
      ) : null}
    </ActionForm>
  );
}
