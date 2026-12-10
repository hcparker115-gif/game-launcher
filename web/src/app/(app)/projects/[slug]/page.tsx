import Link from "next/link";
import { notFound } from "next/navigation";
import { Chat } from "@/components/chat";
import { Icon } from "@/components/icons";
import { AddTaskForm, TaskMover } from "@/components/tasks";
import { Avatar, PageHeader, ScanBadge, timeAgo } from "@/components/ui";
import { db } from "@/lib/db";
import { getRole } from "@/lib/access";
import { ROLE_INFO, roleAtLeast, type Role } from "@/lib/domain";
import { requireUser } from "@/lib/session";

const CHANNELS = ["general", "bugs", "art", "audio", "releases"];
const LANES = [
  { id: "TODO", label: "To do" },
  { id: "DOING", label: "In progress" },
  { id: "DONE", label: "Done" },
] as const;

export default async function ProjectPage({ params, searchParams }: PageProps<"/projects/[slug]">) {
  const user = await requireUser();
  const { slug } = await params;
  const sp = await searchParams;
  const tab = ["board", "members", "releases"].includes(String(sp.tab)) ? String(sp.tab) : "board";
  const channel = CHANNELS.includes(String(sp.ch)) ? String(sp.ch) : "general";

  const project = await db.project.findUnique({
    where: { slug },
    include: {
      owner: true,
      members: { include: { user: true }, orderBy: { createdAt: "asc" } },
      tasks: { include: { assignee: true }, orderBy: { createdAt: "asc" } },
      games: { include: { builds: { orderBy: { createdAt: "desc" }, take: 5 } } },
    },
  });
  if (!project) notFound();
  const role = await getRole(user.id, { projectId: project.id });
  if (!role) notFound(); // projects are private to members

  // Newest 200, shown oldest-first.
  const messages = (
    await db.message.findMany({
      where: { projectId: project.id, channel },
      include: { author: true },
      orderBy: { createdAt: "desc" },
      take: 200,
    })
  ).reverse();
  const activity = await db.activity.findMany({
    where: { OR: [{ projectId: project.id }, { gameId: { in: project.games.map((g) => g.id) } }] },
    include: { actor: true },
    orderBy: { createdAt: "desc" },
    take: 8,
  });
  const canEdit = roleAtLeast(role.role, "CONTRIBUTOR");
  const isAdmin = roleAtLeast(role.role, "ADMIN");
  const members: { id: string; name: string | null; image: string | null; role: Role }[] = [
    { id: project.owner.id, name: project.owner.name, image: project.owner.image, role: "OWNER" },
    ...project.members.map((m) => ({ id: m.userId, name: m.user.name, image: m.user.image, role: m.role as Role })),
  ];

  return (
    <>
      <PageHeader
        eyebrow="Project workspace"
        title={project.name}
        sub={project.description}
        actions={
          <>
            {isAdmin ? <Link href={`/keys?project=${project.id}`} className="btn"><Icon name="key" /> Invite with a key</Link> : null}
            {canEdit ? <Link href="/upload" className="btn btn-primary"><Icon name="upload" /> Publish</Link> : null}
          </>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[1.65fr_.9fr]">
        <div className="min-w-0 space-y-5">
          <nav aria-label="Project sections" className="flex gap-6 border-b border-line">
            {["board", "members", "releases"].map((t) => (
              <Link key={t} href={`?tab=${t}&ch=${channel}`} aria-current={tab === t ? "page" : undefined}
                className={`pb-3 text-sm font-semibold capitalize ${tab === t ? "border-b-2 border-accent text-accent" : "text-muted hover:text-text"}`}>
                {t}
              </Link>
            ))}
          </nav>

          {tab === "board" ? (
            <>
              <div className="grid gap-4 md:grid-cols-3">
                {LANES.map((lane) => {
                  const tasks = project.tasks.filter((t) => t.status === lane.id);
                  return (
                    <section key={lane.id} className="rounded-[var(--radius-card)] bg-surface-1 p-3" aria-label={lane.label}>
                      <h3 className="mb-3 flex justify-between px-1 text-sm font-semibold">{lane.label}<span className="mono text-xs text-muted">{tasks.length}</span></h3>
                      <ul className="space-y-2">
                        {tasks.map((t, i) => (
                          <li key={t.id} className="rounded-[var(--radius-control)] border border-line bg-bg p-3">
                            <p className="mono text-xs text-muted">#{project.tasks.indexOf(t) + 1}</p>
                            <p className="mt-1 text-sm font-semibold">{t.title}</p>
                            <div className="mt-3 flex items-center justify-between">
                              {t.assignee ? <span className="flex items-center gap-1.5 text-xs text-muted"><Avatar name={t.assignee.name} size={20} /> {t.assignee.name}</span> : <span className="text-xs text-muted">Unassigned</span>}
                              {canEdit ? <TaskMover id={t.id} status={t.status} /> : null}
                            </div>
                            <span className="sr-only">Task {i + 1}</span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  );
                })}
              </div>
              {canEdit ? <AddTaskForm projectId={project.id} /> : null}
            </>
          ) : null}

          {tab === "members" ? (
            <section className="card">
              <table className="data">
                <thead><tr><th>Member</th><th>Role</th><th className="max-sm:hidden">Can</th></tr></thead>
                <tbody>
                  {members.map((m) => (
                    <tr key={m.id}>
                      <td><span className="flex items-center gap-3"><Avatar name={m.name} image={m.image} size={30} /><span className="font-semibold">{m.name}</span></span></td>
                      <td className="capitalize">{m.role.toLowerCase()}</td>
                      <td className="text-muted max-sm:hidden">{ROLE_INFO[m.role]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ) : null}

          {tab === "releases" ? (
            <section className="card card-pad">
              <ul>
                {project.games.flatMap((g) => g.builds.map((b) => ({ g, b }))).sort((a, b) => +b.b.createdAt - +a.b.createdAt).map(({ g, b }) => (
                  <li key={b.id} className="row-line flex flex-wrap items-center justify-between gap-3 py-3">
                    <Link href={`/games/${g.slug}`} className="flex items-center gap-2 hover:text-accent"><span className="tag">v{b.version}</span><span className="font-semibold">{g.title}</span></Link>
                    <span className="flex items-center gap-3"><ScanBadge status={b.scanStatus} /><span className="mono text-xs text-muted">{timeAgo(b.createdAt)}</span></span>
                  </li>
                ))}
                {!project.games.length ? <li className="text-muted">No games in this project yet.</li> : null}
              </ul>
            </section>
          ) : null}

          <section className="card card-pad">
            <h2>Activity</h2>
            <ul className="mt-3">
              {activity.map((a) => (
                <li key={a.id} className="row-line flex items-center gap-3 py-2.5 text-sm">
                  <Avatar name={a.actor.name} size={24} />
                  <p className="flex-1"><strong>{a.actor.name}</strong> {a.summary}</p>
                  <span className="mono text-xs text-muted">{timeAgo(a.createdAt)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <Chat
          projectId={project.id}
          channel={channel}
          channels={CHANNELS}
          tab={tab}
          me={{ name: user.name }}
          messages={messages.map((m) => ({ id: m.id, body: m.body, author: m.author.name ?? "?", at: m.createdAt.toISOString() }))}
        />
      </div>
    </>
  );
}
