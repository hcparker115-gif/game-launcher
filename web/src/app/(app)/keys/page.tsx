import Link from "next/link";
import { Icon } from "@/components/icons";
import { CreateKeyButton, RevokeButton } from "@/components/keys";
import { EmptyState, PageHeader } from "@/components/ui";
import { db } from "@/lib/db";
import { activeMembershipWhere } from "@/lib/access";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Access keys" };

function keyStatus(k: { revokedAt: Date | null; expiresAt: Date | null; maxUses: number | null; uses: number }) {
  if (k.revokedAt) return { label: "Revoked", cls: "badge-quarantined", icon: "stop" as const };
  if (k.expiresAt && k.expiresAt < new Date()) return { label: "Expired", cls: "badge-pending", icon: "clock" as const };
  if (k.maxUses != null && k.uses >= k.maxUses) return { label: "Used", cls: "", icon: "key" as const };
  return { label: "Active", cls: "badge-clean", icon: "check" as const };
}

export default async function KeysPage({ searchParams }: PageProps<"/keys">) {
  const user = await requireUser();
  const sp = await searchParams;
  const filter = String(sp.status ?? "all");

  // Everything this user can issue keys for: owned + *active* ADMIN grants,
  // including games they administer through their project.
  const adminOf = await db.membership.findMany({ where: { userId: user.id, role: { in: ["ADMIN", "OWNER"] }, ...activeMembershipWhere() } });
  const projects = await db.project.findMany({
    where: { OR: [{ ownerId: user.id }, { id: { in: adminOf.map((m) => m.projectId).filter(Boolean) as string[] } }] },
    select: { id: true, name: true, ownerId: true },
  });
  const ownedProjectIds = projects.filter((p) => p.ownerId === user.id).map((p) => p.id);
  const games = (
    await db.game.findMany({
      where: {
        OR: [
          { ownerId: user.id },
          { id: { in: adminOf.map((m) => m.gameId).filter(Boolean) as string[] } },
          { projectId: { in: projects.map((p) => p.id) } },
        ],
      },
      select: { id: true, title: true, ownerId: true, projectId: true },
    })
  ).map((g) => ({ ...g, owner: g.ownerId === user.id || (!!g.projectId && ownedProjectIds.includes(g.projectId)) }));
  const keys = await db.accessKey.findMany({
    where: { OR: [{ gameId: { in: games.map((g) => g.id) } }, { projectId: { in: projects.map((p) => p.id) } }] },
    include: { game: { select: { title: true } }, project: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });
  const rows = keys.map((k) => ({ k, s: keyStatus(k) })).filter((r) => filter === "all" || r.s.label.toLowerCase() === filter);
  const targets = [
    ...projects.map((p) => ({ kind: "project" as const, id: p.id, name: p.name, owner: p.ownerId === user.id })),
    ...games.map((g) => ({ kind: "game" as const, id: g.id, name: g.title, owner: g.owner })),
  ];
  const preselect = String(sp.game ?? sp.project ?? "");

  return (
    <>
      <PageHeader
        eyebrow="Owner tools"
        title="Access keys"
        sub="Hand out keys to give people access to your games and projects, on your terms."
        actions={
          <>
            <Link href="/redeem" className="btn btn-lg"><Icon name="key" /> Redeem a key</Link>
            {targets.length ? <CreateKeyButton targets={targets} preselect={preselect} /> : null}
          </>
        }
      />
      <section className="card card-pad">
        <div className="flex items-baseline justify-between">
          <h2>Issued keys</h2>
          <p className="mono text-xs text-muted">{keys.length} issued</p>
        </div>
        <nav className="mt-4 flex gap-5 border-b border-line" aria-label="Filter keys">
          {["all", "active", "used", "revoked", "expired"].map((f) => (
            <Link key={f} href={`?status=${f}`} aria-current={filter === f ? "page" : undefined}
              className={`pb-2.5 text-sm capitalize ${filter === f ? "border-b-2 border-accent text-accent" : "text-muted hover:text-text"}`}>{f}</Link>
          ))}
        </nav>
        {rows.length ? (
          <>
          {/* Narrow screens: labeled records instead of a sideways-scrolling table. */}
          <ul className="mt-3 space-y-3 md:hidden">
            {rows.map(({ k, s }) => (
              <li key={k.id} className="rounded-[var(--radius-control)] border border-line p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{k.label || "Untitled key"}</p>
                    <p className="text-xs text-muted">{k.project?.name ?? k.game?.title} · {k.projectId ? "Project" : "Game"}</p>
                  </div>
                  <span className={`pill ${s.cls}`}><Icon name={s.icon} size={12} /> {s.label}</span>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                  <dt className="text-muted">Key</dt><dd className="mono text-xs">{k.prefix}-•••••</dd>
                  <dt className="text-muted">Role</dt><dd className="capitalize">{k.role.toLowerCase()}</dd>
                  <dt className="text-muted">Uses</dt><dd className="mono">{k.uses} / {k.maxUses ?? "∞"}</dd>
                  <dt className="text-muted">Expiry</dt><dd className="mono text-xs">{k.expiresAt ? k.expiresAt.toISOString().slice(0, 10) : "Never"}{k.accessExpiresWithKey ? " (access ends too)" : ""}</dd>
                  <dt className="text-muted">Rate</dt><dd className="text-xs">{k.dailyDownloadLimit ? `${k.dailyDownloadLimit} downloads/day` : "Unlimited"}</dd>
                </dl>
                {!k.revokedAt ? <div className="mt-3"><RevokeButton id={k.id} label={k.label} /></div> : null}
              </li>
            ))}
          </ul>
          <div className="mt-2 hidden overflow-x-auto md:block">
            <table className="data min-w-[760px]">
              <thead><tr><th>Key / scope</th><th>Role</th><th>Uses</th><th>Expiry</th><th>Rate</th><th>Status</th><th><span className="sr-only">Action</span></th></tr></thead>
              <tbody>
                {rows.map(({ k, s }) => (
                  <tr key={k.id}>
                    <td>
                      <p className="font-semibold">{k.label || "Untitled key"}</p>
                      <p className="text-xs text-muted">{k.project?.name ?? k.game?.title} · {k.projectId ? "Project" : "Game"}</p>
                      <p className="mono text-xs text-muted">{k.prefix}-•••••</p>
                    </td>
                    <td className="capitalize">{k.role.toLowerCase()}</td>
                    <td className="mono">{k.uses} / {k.maxUses ?? "∞"}</td>
                    <td className="mono text-xs">{k.expiresAt ? k.expiresAt.toISOString().slice(0, 10) : "Never"}{k.accessExpiresWithKey ? <span className="block text-muted">access ends too</span> : null}</td>
                    <td className="text-xs">{k.dailyDownloadLimit ? `${k.dailyDownloadLimit} downloads/day` : "Unlimited"}</td>
                    <td><span className={`pill ${s.cls}`}><Icon name={s.icon} size={12} /> {s.label}</span></td>
                    <td>{!k.revokedAt ? <RevokeButton id={k.id} label={k.label} /> : <span className="text-muted">—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        ) : (
          <div className="mt-6"><EmptyState title={keys.length ? "No keys match" : "No keys yet"}>{targets.length ? "Create a key to invite someone." : "Own a game or project (or be its admin) to issue keys."}</EmptyState></div>
        )}
      </section>
    </>
  );
}
