import Link from "next/link";
import { NewProjectForm } from "@/components/forms";
import { Icon } from "@/components/icons";
import { EmptyState, PageHeader } from "@/components/ui";
import { myStuff } from "@/lib/queries";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Projects" };

export default async function ProjectsPage() {
  const user = await requireUser();
  const { projects } = await myStuff(user.id);
  return (
    <>
      <PageHeader eyebrow="Creator workshop" title="Projects" sub="Groups that build games together. Invite people with access keys." actions={<Link href="/redeem" className="btn"><Icon name="key" /> Redeem a key</Link>} />
      <div className="grid gap-6 lg:grid-cols-[1.65fr_.9fr]">
        <section className="grid content-start gap-4 sm:grid-cols-2">
          {projects.map((p) => (
            <Link key={p.id} href={`/projects/${p.slug}`} className="card card-pad block transition-colors hover:border-line-control">
              <p className="mono text-xs text-muted">led by {p.owner.name}</p>
              <h2 className="mt-1">{p.name}</h2>
              <p className="mt-2 line-clamp-2 text-sm text-muted">{p.description}</p>
              <p className="mono mt-4 flex gap-4 text-xs text-muted">
                <span className="flex items-center gap-1"><Icon name="users" size={14} /> {p._count.members + 1}</span>
                <span>{p._count.games} game(s)</span>
                <span>{p._count.tasks} task(s)</span>
              </p>
            </Link>
          ))}
          {!projects.length ? <div className="sm:col-span-2"><EmptyState title="No projects yet">Start one, or redeem a key someone gave you.</EmptyState></div> : null}
        </section>
        <aside className="card card-pad h-fit">
          <h2>Start a project</h2>
          <NewProjectForm />
        </aside>
      </div>
    </>
  );
}
