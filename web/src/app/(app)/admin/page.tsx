import Link from "next/link";
import { adminDeleteBuild, approveRelease, overrideScan, rejectRelease, rescanBuild } from "@/app/actions";
import { approveArt, rejectArt } from "@/app/art-actions";
import { ART_SPECS, artworkSrc, type ArtKind } from "@/lib/artwork-spec";
import { EmptyState, fmtBytes, PageHeader, ScanBadge, timeAgo } from "@/components/ui";
import { db } from "@/lib/db";
import { requireStaffPage } from "@/lib/session";

export const metadata = { title: "Review desk" };

export default async function AdminPage() {
  const user = await requireStaffPage();
  const builds = await db.build.findMany({
    where: { scanStatus: { in: ["QUARANTINED", "ERROR", "QUEUED", "SCANNING"] } },
    include: { game: true, uploader: true, findings: { where: { severity: { in: ["MALICIOUS", "POLICY"] } } } },
    orderBy: { createdAt: "desc" },
  });
  const counts = await db.build.groupBy({ by: ["scanStatus"], _count: true });
  const requests = await db.game.findMany({
    where: { pendingBuildId: { not: null } },
    include: { owner: true, builds: true },
    orderBy: { reviewRequestedAt: "asc" },
  });
  const art = await db.artwork.findMany({
    where: { status: "PENDING" },
    include: { uploader: true, game: { select: { title: true, slug: true } }, profileUser: { select: { id: true, name: true } } },
    orderBy: { createdAt: "asc" },
  });

  return (
    <>
      <PageHeader eyebrow="Staff" title="Review desk" sub="Approve releases and member artwork by hand, and handle quarantined or failed builds. Uploaders are accountable by Discord identity." />

      <section className="mb-8" aria-labelledby="approvals">
        <h2 id="approvals" className="display mb-3 text-2xl">Release approvals <span className="mono text-sm text-muted">({requests.length})</span></h2>
        {requests.length ? (
          <ul className="space-y-3">
            {requests.map((g) => {
              const b = g.builds.find((x) => x.id === g.pendingBuildId);
              if (!b) return null;
              return (
                <li key={g.id} className="card card-pad flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <Link href={`/games/${g.slug}`} className="font-semibold hover:text-accent">{g.title} v{b.version}</Link>
                    <p className="mono text-xs text-muted">
                      {b.fileName} · {fmtBytes(b.sizeBytes)} · by {g.owner.name} ({g.owner.discordId ?? "no Discord"}) · requested {g.reviewRequestedAt ? timeAgo(g.reviewRequestedAt) : ""}
                    </p>
                    <p className="mono mt-1 break-all text-xs text-muted">sha256 {b.sha256}</p>
                    <div className="mt-2"><ScanBadge status={b.scanStatus} /></div>
                  </div>
                  <div className="flex flex-wrap items-start gap-2">
                    {b.scanStatus === "CLEAN" ? <a href={`/api/builds/${b.id}/download`} className="btn btn-sm">Download to test</a> : null}
                    <form action={approveRelease.bind(null, g.id, b.id)}><button className="btn btn-sm btn-primary" disabled={b.scanStatus !== "CLEAN"}>Approve &amp; release</button></form>
                    <form action={rejectRelease.bind(null, g.id, b.id)} className="flex flex-wrap gap-2">
                      <input name="note" className="input min-h-9 min-w-[200px] py-1 text-sm" placeholder="Reason" maxLength={500} aria-label={`Reason for sending back ${g.title}`} />
                      <button className="btn btn-sm btn-danger">Send back</button>
                    </form>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="card card-pad text-muted">No releases waiting for approval.</p>
        )}
      </section>

      <section className="mb-8" aria-labelledby="art-approvals">
        <h2 id="art-approvals" className="display mb-3 text-2xl">Artwork approvals <span className="mono text-sm text-muted">({art.length})</span></h2>
        {art.length ? (
          <ul className="grid gap-4 md:grid-cols-2">
            {art.map((a) => {
              const spec = ART_SPECS[a.kind as ArtKind];
              const where = a.game ? { href: `/games/${a.game.slug}`, label: a.game.title } : { href: `/members/${a.profileUser?.id}`, label: `${a.profileUser?.name ?? "Member"}'s profile` };
              return (
                <li key={a.id} className="card overflow-hidden">
                  <div className="flex justify-center bg-[#05080e]">
                    <a href={artworkSrc(a.id, 3840)} target="_blank" rel="noopener" className="block w-full" style={{ maxWidth: spec.aspect < 1 ? 240 : undefined }} title="Open full size">
                      {/* eslint-disable-next-line @next/next/no-img-element -- our own access-checked artwork route */}
                      <img src={artworkSrc(a.id, 1280)} alt={`${spec.label} waiting for review`} className="block w-full" style={{ aspectRatio: String(spec.aspect), objectFit: "cover" }} />
                    </a>
                  </div>
                  <div className="card-pad space-y-3">
                    <div>
                      <p className="font-semibold"><span className="pill mr-2">{spec.label}</span><Link href={where.href} className="hover:text-accent">{where.label}</Link></p>
                      <p className="mono mt-1 text-xs text-muted">by {a.uploader.name} ({a.uploader.discordId ?? "no Discord"}) · {a.width}×{a.height} · {timeAgo(a.createdAt)}</p>
                    </div>
                    <div className="flex flex-wrap items-start gap-2">
                      <form action={approveArt.bind(null, a.id)}><button className="btn btn-sm btn-primary">Approve</button></form>
                      <form action={rejectArt.bind(null, a.id)} className="flex flex-1 flex-wrap gap-2">
                        <input name="note" className="input min-h-9 min-w-[160px] flex-1 py-1 text-sm" placeholder="Reason (they see this)" maxLength={300} aria-label={`Reason for sending back the ${spec.label.toLowerCase()} for ${where.label}`} />
                        <button className="btn btn-sm btn-danger">Send back</button>
                      </form>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="card card-pad text-muted">No artwork waiting for approval.</p>
        )}
      </section>

      <h2 className="display mb-3 text-2xl">Scan problems</h2>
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
                  <td className="mono text-xs">{b.findings.map((f) => f.rule).join(", ") || (b.scanStatus === "ERROR" ? "scanner unavailable" : "—")}</td>
                  <td>
                    <div className="flex flex-wrap gap-2">
                      {user.isAdmin && b.scanStatus === "ERROR" && !b.findings.length ? (
                        <form action={overrideScan.bind(null, b.id)}>
                          <button className="btn btn-sm btn-primary" title="Scanners aren't installed. Built-in checks still run and must pass.">Allow without full scan</button>
                        </form>
                      ) : null}
                      <form action={rescanBuild.bind(null, b.id)}><button className="btn btn-sm">Rescan</button></form>
                      {user.isAdmin ? <form action={adminDeleteBuild.bind(null, b.id)}><button className="btn btn-sm btn-danger">Delete file</button></form> : null}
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
