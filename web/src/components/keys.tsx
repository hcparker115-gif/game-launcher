"use client";
import { useActionState, useRef, useState, useTransition } from "react";
import { createKeyAction, redeemKeyAction, revokeKey } from "@/app/actions";
import { FormError } from "@/components/forms";
import { Icon } from "@/components/icons";
import { ROLE_INFO } from "@/lib/domain";

type Target = { kind: "game" | "project"; id: string; name: string; owner: boolean };

export function CreateKeyButton({ targets, preselect }: { targets: Target[]; preselect?: string }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [state, action, pending] = useActionState(createKeyAction, undefined);
  const [targetId, setTargetId] = useState(targets.find((t) => t.id === preselect)?.id ?? targets[0]?.id);
  const [copied, setCopied] = useState(false);
  const target = targets.find((t) => t.id === targetId) ?? targets[0];

  return (
    <>
      <button className="btn btn-primary btn-lg" onClick={() => dlg.current?.showModal()}><Icon name="plus" /> Create key</button>
      <dialog ref={dlg} className="modal m-auto" aria-labelledby="ck-h" onClose={() => setCopied(false)}>
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 id="ck-h" className="display text-3xl">{state?.code ? "Key created" : "Create key"}</h2>
          <button className="btn btn-sm border-transparent" aria-label="Close" onClick={() => dlg.current?.close()}><Icon name="x" /></button>
        </div>
        {state?.code ? (
          <div className="space-y-4 p-6">
            <p className="text-sm text-muted">{state.ok}</p>
            <div className="flex items-center gap-2 rounded-[var(--radius-control)] border border-line-control bg-bg p-3">
              <code className="mono flex-1 text-lg break-all text-accent">{state.code}</code>
              <button className="btn btn-sm" onClick={async () => { await navigator.clipboard.writeText(state.code!); setCopied(true); }}>
                <Icon name={copied ? "check" : "copy"} size={14} /> {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <p className="text-xs text-muted">Only a hash is stored. If you lose it, revoke it and make a new one.</p>
            <button className="btn" onClick={() => { dlg.current?.close(); location.reload(); }}>Done</button>
          </div>
        ) : (
          <form action={action} className="grid gap-4 overflow-y-auto p-6">
            <FormError state={state} />
            <input type="hidden" name="target" value={target?.kind} />
            <div className="field"><label htmlFor="k-label">Label</label><input id="k-label" name="label" className="input" placeholder="e.g. Playtest wave 3" maxLength={60} /></div>
            <div className="field">
              <label htmlFor="k-target">Grants access to</label>
              <select id="k-target" name="targetId" className="input" value={targetId} onChange={(e) => setTargetId(e.target.value)}>
                {targets.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.kind})</option>)}
              </select>
            </div>
            <fieldset className="field">
              <legend className="label mb-1">Role</legend>
              {(["VIEWER", "TESTER", "CONTRIBUTOR", "ADMIN"] as const).filter((r) => r !== "ADMIN" || target?.owner).map((r) => (
                <label key={r} className="flex items-start gap-2 rounded-[var(--radius-control)] border border-line p-2.5 text-sm has-[:checked]:border-accent">
                  <input type="radio" name="role" value={r} defaultChecked={r === "TESTER"} className="mt-1" />
                  <span><strong className="capitalize">{r.toLowerCase()}</strong><span className="block text-xs text-muted">{ROLE_INFO[r]}</span></span>
                </label>
              ))}
            </fieldset>
            <div className="grid grid-cols-3 gap-3">
              <div className="field"><label htmlFor="k-max">Max uses</label><input id="k-max" name="maxUses" type="number" min={1} max={10000} className="input" placeholder="∞" /></div>
              <div className="field"><label htmlFor="k-exp">Expires (days)</label><input id="k-exp" name="expiresInDays" type="number" min={1} max={365} className="input" placeholder="Never" /></div>
              <div className="field"><label htmlFor="k-rate">Downloads/day</label><input id="k-rate" name="dailyDownloadLimit" type="number" min={1} max={1000} className="input" placeholder="∞" /></div>
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="accessExpiresWithKey" /> Access granted by this key ends when the key expires</label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn" onClick={() => dlg.current?.close()}>Cancel</button>
              <button className="btn btn-primary" disabled={pending}><Icon name="key" /> {pending ? "Creating…" : "Create key"}</button>
            </div>
          </form>
        )}
      </dialog>
    </>
  );
}

export function RevokeButton({ id, label }: { id: string; label: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      className="link text-sm font-semibold text-danger"
      disabled={pending}
      onClick={() => {
        if (confirm(`Revoke "${label || "this key"}"? Nobody can redeem it again, and access it granted is removed.`)) start(() => revokeKey(id));
      }}
    >
      {pending ? "Revoking…" : "Revoke"}
    </button>
  );
}

export function RedeemForm() {
  const [state, action, pending] = useActionState(redeemKeyAction, undefined);
  const p = state?.preview;
  return (
    <form action={action} className="mt-6 grid gap-4">
      {state?.error ? <p role="alert" className="rounded-[var(--radius-control)] bg-danger-bg px-3 py-2 text-sm text-danger">{state.error}</p> : null}
      <div className="field">
        <label htmlFor="code">Access key</label>
        {/* Stays editable after an error so the member can fix a typo. */}
        <input id="code" name="code" required defaultValue={state?.code} key={state?.code} readOnly={!!p}
          className="input mono text-lg uppercase tracking-wider" placeholder="POD-XXXXX-XXXXX-XXXXX-XXXXX" autoComplete="off" spellCheck={false} />
      </div>
      {p ? (
        <section className="rounded-[var(--radius-card)] border border-line-control p-4" aria-live="polite">
          <p className="eyebrow">Review before accepting</p>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            <dt className="text-muted">Grants access to</dt><dd className="font-semibold">{p.destination} <span className="text-muted">({p.kind})</span></dd>
            <dt className="text-muted">Role</dt><dd className="capitalize">{p.role.toLowerCase()}: <span className="text-muted">{ROLE_INFO[p.role as keyof typeof ROLE_INFO]}</span></dd>
            <dt className="text-muted">Uses left</dt><dd className="mono">{p.usesLeft ?? "Unlimited"}</dd>
            <dt className="text-muted">Key expires</dt><dd className="mono">{p.expiresAt ? p.expiresAt.slice(0, 10) : "Never"}{p.accessExpiresWithKey ? " (your access ends then too)" : ""}</dd>
            <dt className="text-muted">Downloads</dt><dd>{p.dailyDownloadLimit ? `${p.dailyDownloadLimit} per day` : "Unlimited"}</dd>
          </dl>
          <p className="mt-3 text-xs text-muted">Accepting uses one redemption. Terms are checked again when you accept.</p>
        </section>
      ) : null}
      <div className="flex gap-3">
        {p ? (
          <>
            <button name="intent" value="accept" className="btn btn-primary btn-lg" disabled={pending}><Icon name="check" /> {pending ? "Joining…" : "Accept & join"}</button>
            <a href="/redeem" className="btn btn-lg">Use a different key</a>
          </>
        ) : (
          <button name="intent" value="review" className="btn btn-primary btn-lg" disabled={pending}><Icon name="key" /> {pending ? "Checking…" : "Review key"}</button>
        )}
      </div>
    </form>
  );
}
