"use client";
import { useActionState } from "react";
import { createGame, createProject, type ActionState } from "@/app/actions";
import { Icon } from "@/components/icons";

export function FormError({ state }: { state: ActionState }) {
  if (!state?.error) return null;
  return <p role="alert" className="rounded-[var(--radius-control)] bg-danger-bg px-3 py-2 text-sm text-danger">{state.error}</p>;
}

export function NewGameForm({ projects }: { projects: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(createGame, undefined);
  return (
    <form action={action} className="mt-6 grid gap-5">
      <FormError state={state} />
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="field"><label htmlFor="title">Title</label><input id="title" name="title" required minLength={2} maxLength={80} className="input" /></div>
        <div className="field">
          <label htmlFor="projectId">Team project</label>
          <select id="projectId" name="projectId" className="input">
            <option value="">Solo (just me)</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
      </div>
      <div className="field"><label htmlFor="tagline">Tagline</label><input id="tagline" name="tagline" maxLength={140} className="input" placeholder="One line that sells it" /></div>
      <div className="field"><label htmlFor="description">Description</label><textarea id="description" name="description" className="input" placeholder="What is it, how do you play, what's new?" /></div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="field">
          <label htmlFor="aiTools">AI tools used</label>
          <input id="aiTools" name="aiTools" className="input" placeholder="Claude, GPT, Suno" />
          <span className="hint">Comma separated</span>
        </div>
        <div className="field">
          <label htmlFor="tags">Genres</label>
          <input id="tags" name="tags" className="input" placeholder="racing, roguelite" />
          <span className="hint">Comma separated</span>
        </div>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="field"><label htmlFor="repoUrl">GitHub repo (optional)</label><input id="repoUrl" name="repoUrl" type="url" className="input" placeholder="https://github.com/…" /></div>
        <div className="field">
          <span className="label">Thumbnail and artwork</span>
          <p className="hint mt-1">On the next step you can upload a thumbnail, banner and side banner (a mod checks them first), or pick Reef art.</p>
        </div>
      </div>
      <fieldset className="field">
        <legend className="label mb-2">Who can see it once published?</legend>
        <label className="flex items-center gap-2 text-sm"><input type="radio" name="visibility" value="POD" defaultChecked /> Everyone in The Pod</label>
        <label className="flex items-center gap-2 text-sm"><input type="radio" name="visibility" value="KEY" /> Only people with a key</label>
      </fieldset>
      <div><button className="btn btn-primary" disabled={pending}><Icon name="arrow" /> {pending ? "Saving…" : "Continue to files"}</button></div>
    </form>
  );
}

export function NewProjectForm() {
  const [state, action, pending] = useActionState(createProject, undefined);
  return (
    <form action={action} className="mt-4 grid gap-4">
      <FormError state={state} />
      <div className="field"><label htmlFor="pname">Project name</label><input id="pname" name="name" required minLength={2} maxLength={80} className="input" /></div>
      <div className="field"><label htmlFor="pdesc">What are you building?</label><textarea id="pdesc" name="description" className="input" /></div>
      <div><button className="btn btn-primary" disabled={pending}><Icon name="plus" /> {pending ? "Creating…" : "Start project"}</button></div>
    </form>
  );
}
