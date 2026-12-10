import Link from "next/link";
import { NewGameForm } from "@/components/forms";
import { PageHeader, ScanBadge } from "@/components/ui";
import { db } from "@/lib/db";
import { roleAtLeast } from "@/lib/domain";
import { myStuff } from "@/lib/queries";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Publish" };

export default async function UploadPage() {
  const user = await requireUser();
  const { games, projects, memberships } = await myStuff(user.id);
  const canPost = (g: (typeof games)[number]) =>
    g.ownerId === user.id || memberships.some((m) => (m.gameId === g.id || (g.projectId && m.projectId === g.projectId)) && roleAtLeast(m.role, "CONTRIBUTOR"));
  const mine = games.filter(canPost);
  const contribProjects = await db.project.findMany({
    where: { id: { in: projects.filter((p) => p.ownerId === user.id || memberships.some((m) => m.projectId === p.id && roleAtLeast(m.role, "CONTRIBUTOR"))).map((p) => p.id) } },
    select: { id: true, name: true },
  });

  return (
    <>
      <PageHeader eyebrow="Creator workshop" title="Publish" sub="Every file is scanned before anyone can download it." />
      <div className="grid gap-6 lg:grid-cols-[1.65fr_.9fr]">
        <section className="card card-pad">
          <h2>New game</h2>
          <p className="mt-1 text-sm text-muted">Step 1 of 4: details. Next you&apos;ll upload a build and watch it scan.</p>
          <NewGameForm projects={contribProjects} />
        </section>
        <aside className="card card-pad h-fit">
          <h2>Upload a new version</h2>
          <ul className="mt-3">
            {mine.map((g) => (
              <li key={g.id} className="row-line py-3">
                <Link href={`/upload/${g.slug}`} className="flex items-center justify-between gap-3 hover:text-accent">
                  <span className="font-semibold">{g.title}</span>
                  <ScanBadge status={g.builds[0]?.scanStatus} />
                </Link>
              </li>
            ))}
            {!mine.length ? <li className="py-3 text-muted">You haven&apos;t made any games yet.</li> : null}
          </ul>
        </aside>
      </div>
    </>
  );
}
