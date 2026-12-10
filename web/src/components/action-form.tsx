"use client";
// A form bound to a server action that returns { ok } or { error }, shown inline.
import { useActionState, type ReactNode } from "react";
import type { StaffState } from "@/app/staff-actions";

export function ActionForm({ action, children, className, confirm, submit, submitClass = "btn btn-sm", pendingLabel = "Saving…" }: {
  action: (state: StaffState, form: FormData) => Promise<StaffState>;
  children?: ReactNode;
  className?: string;
  /** Ask before submitting (destructive actions). */
  confirm?: string;
  submit: ReactNode;
  submitClass?: string;
  pendingLabel?: string;
}) {
  const [state, run, pending] = useActionState(action, undefined);
  return (
    <form
      action={run}
      className={className}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {children}
      <button className={submitClass} disabled={pending}>{pending ? pendingLabel : submit}</button>
      {state?.error ? <p role="alert" className="basis-full text-xs text-danger">{state.error}</p> : null}
      {state?.ok ? <p role="status" className="basis-full text-xs text-success">{state.ok}</p> : null}
    </form>
  );
}
