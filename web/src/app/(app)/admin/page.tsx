import Link from "next/link";
import { notFound } from "next/navigation";
import { adminDeleteBuild, rescanBuild } from "@/app/actions";
import { EmptyState, fmtBytes, PageHeader, ScanBadge, timeAgo } from "@/components/ui";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Scan review" };

export default async function AdminPage() {
  const user = await requireUser();
  if (!user.isAdmin) notFound();
  const builds = await db.build.findMany({
    where: { scanStatus: { in: ["QUARANTINED", "ERROR", "QUEUED", "SCANNING"] } },
    include: { game: true, uploader: true, findings: { where: { severity: { in: ["MALICIOUS", "POLICY"] } } } },
    orderBy: { createdAt: "desc" },
  });
  const counts = await db.build.groupBy({ by: ["scanStatus"], _count: true });

  return (
    <>
      <PageHeader eyebrow="Safety" title="Scan review" sub="Quarantined and failed builds across The Pod. Uploaders are accountable by Discord identity." />
      <div className="mb-6 flex flex-wrap gap-3">
        {counts.map((c) => <span key={c.scanStatus} className="card flex items-center gap-3 px-4 py-3"><ScanBadge status={c.scanStatus} /><span className="display text-2xl">{c._count}</span></span>)}
      </div>
      {builds.length ? (
        <section className="card overflow-x-auto">
          <table className="data min-w-[820px]">
            <thead><tr><th>Build</th><th>Uploader</th><th>Status</th><th>Why</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {builds.map((b) => (
                <tr key={b.id}>
                  <td><Link href={`/games/${b.game.slug}`} className="font-semibold hover:text-accent">{b.game.title} v{b.version}</Link><p className="mono text-xs text-muted">{b.fileName} · {fmtBytes(b.sizeBytes)} · {timeAgo(b.createdAt)}</p></td>
                  <td>{b.uploader.name}<p className="mono text-xs text-muted">{b.uploader.discordId ?? "dev user"}</p></td>
                  <td><ScanBadge status={b.scanStatus} /></td>
                  <td className="mono text-xs">{b.findings.map((f) => f.rule).join(", ") || "—"}</td>
                  <td>
                    <div className="flex gap-2">
                      <form action={rescanBuild.bind(null, b.id)}><button className="btn btn-sm">Rescan</button></form>
                      <form action={adminDeleteBuild.bind(null, b.id)}><button className="btn btn-sm btn-danger">Delete file</button></form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : (
        <EmptyState title="All clear">No builds need review.</EmptyState>
      )}
    </>
  );
}
