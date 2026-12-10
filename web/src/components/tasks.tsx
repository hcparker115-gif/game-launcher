"use client";
import { useActionState, useTransition } from "react";
import { addTask, moveTask } from "@/app/actions";
import { Icon } from "@/components/icons";

export function TaskMover({ id, status }: { id: string; status: string }) {
  const [pending, start] = useTransition();
  return (
    <select
      aria-label="Move task"
      className="input !min-h-0 !w-auto !py-1 text-xs"
      defaultValue={status}
      disabled={pending}
      onChange={(e) => start(() => moveTask(id, e.target.value as "TODO" | "DOING" | "DONE"))}
    >
      <option value="TODO">To do</option>
      <option value="DOING">Doing</option>
      <option value="DONE">Done</option>
    </select>
  );
}

export function AddTaskForm({ projectId }: { projectId: string }) {
  const [state, action, pending] = useActionState(addTask, undefined);
  return (
    <form action={action} className="flex gap-2">
      <input type="hidden" name="projectId" value={projectId} />
      <label htmlFor="newtask" className="sr-only">New task</label>
      <input id="newtask" name="title" className="input" placeholder="Add a task…" maxLength={200} required />
      <button className="btn" disabled={pending}><Icon name="plus" /> Add</button>
      {state?.error ? <p className="text-sm text-danger">{state.error}</p> : null}
    </form>
  );
}
