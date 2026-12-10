import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Icon } from "@/components/icons";
import { Avatar, EmptyState, PageHeader, timeAgo } from "@/components/ui";
import { banUser, setSiteRole, unbanUser } from "@/app/staff-actions";
import { db } from "@/lib/db";
import { requireStaffPage } from "@/lib/session";
import { canBan, canSetRole, ROLE_LABEL } from "@/lib/staff";

export const metadata = { title: "Members" };

const FILTERS = [
  { id: "all", label: "Everyone" },
  { id: "staff", label: "Staff" },
  { id: "suspended", label: "Suspended" },
] as const;

const ROLE_PILL: Record<string, string> = { OWNER: "badge-pending", ADMIN: "badge-info", MOD: "badge-clean" };

/** Staff: everyone who has signed in, their staff role, and suspensions. */
export default async function MembersPage({ searchParams }: PageProps<"/admin/members">) {
  const actor = await requireStaffPage();
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const q = one(sp.q).trim();
  const filter = FILTERS.some((f) => f.id === one(sp.show)) ? one(sp.show) : "all";

  const members = await db.user.findMany({
    where: {
      ...(q ? { OR: [{ name: { contains: q } }, { discordId: { contains: q } }] } : {}),
      ...(filter === "staff" ? { siteRole: { not: null } } : filter === "suspended" ? { bannedAt: { not: null } } : {}),
    },
    include: { _count: { select: { ownedGames: true, builds: true, downloads: true } } },
    orderBy: [{ siteRole: { sort: "asc", nulls: "last" } }, { lastSeenAt: { sort: "desc", nulls: "last" } }],
    take: 200,
  });
  const staffCount = await db.user.count({ where: { siteRole: { not: null } } });
  const total = await db.user.count();

  return (
    <>
      <PageHeader
        eyebrow="Staff"
        title="Members"
        sub={<>{total} member{total === 1 ? "" : "s"} have signed in · {staffCount} on staff. {actor.isOwner ? "As owner you can add and remove admins and mods." : actor.isAdmin ? "Admins can add and remove mods." : "Mods can suspend regular members."}</>}
      />

      <details className="card card-pad mb-6 text-sm">
        <summary className="cursor-pointer font-semibold">What each staff role can do</summary>
        <dl className="mt-4 grid gap-4 md:grid-cols-3">
          <div><dt className="pill badge-pending">Owner</dt><dd className="mt-2 text-muted">Everything. Adds and removes admins. Set by Discord ID in the server config, so nobody can remove it from the site.</dd></div>
          <div><dt className="pill badge-info">Admin</dt><dd className="mt-2 text-muted">Everything mods can do, plus adding and removing mods, allowing builds without the full scan, deleting builds, featuring games and posting the announcement.</dd></div>
          <div><dt className="pill badge-clean">Mod</dt><dd className="mt-2 text-muted">Approves or sends back releases, rescans builds, takes games down and restores them, suspends regular members and reads the site log.</dd></div>
        </dl>
      </details>

      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <nav className="flex flex-wrap gap-2" aria-label="Filter members">
          {FILTERS.map((f) => (
            <Link key={f.id} href={`/admin/members${f.id === "all" ? "" : `?show=${f.id}`}`} aria-current={filter === f.id ? "page" : undefined} className={`btn btn-sm ${filter === f.id ? "btn-primary" : ""}`}>{f.label}</Link>
          ))}
        </nav>
        <form className="flex gap-2" action="/admin/members">
          {filter !== "all" ? <input type="hidden" name="show" value={filter} /> : null}
          <label className="sr-only" htmlFor="mq">Search members</label>
          <input id="mq" name="q" defaultValue={q} placeholder="Name or Discord ID" className="input min-h-9 w-56 py-1 text-sm" />
          <button className="btn btn-sm"><Icon name="search" size={14} /> Search</button>
        </form>
      </div>

      {members.length ? (
        <ul className="card">
          {members.map((m) => {
            const roleOptions = (["MOD", "ADMIN"] as const).filter((r) => canSetRole(actor, m, r));
            const canDemote = !!m.siteRole && canSetRole(actor, m, null);
            const manageable = roleOptions.length > 0 || canDemote;
            return (
              <li key={m.id} className="row-line grid gap-4 px-5 py-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.4fr)] lg:items-center">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={m.name} image={m.image} size={40} />
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                      <Link href={`/members/${m.id}`} className="truncate hover:text-accent">{m.name ?? "Unknown"}</Link>
                      {m.siteRole ? <span className={`pill ${ROLE_PILL[m.siteRole] ?? ""}`}>{ROLE_LABEL[m.siteRole]}</span> : null}
                      {m.bannedAt ? <span className="pill badge-quarantined"><Icon name="ban" size={12} /> Suspended</span> : null}
                      {m.id === actor.id ? <span className="pill">You</span> : null}
                    </p>
                    <p className="mono truncate text-xs text-muted">{m.discordId ?? "no Discord"}</p>
                  </div>
                </div>

                <div className="mono grid grid-cols-3 gap-2 text-xs text-muted lg:grid-cols-[repeat(3,auto)] lg:justify-start lg:gap-5">
                  <span title="Games owned"><strong className="block text-sm text-text">{m._count.ownedGames}</strong>games</span>
                  <span title="Builds uploaded"><strong className="block text-sm text-text">{m._count.builds}</strong>uploads</span>
                  <span title="Downloads"><strong className="block text-sm text-text">{m._count.downloads}</strong>downloads</span>
                  <span className="col-span-3 whitespace-nowrap">joined {timeAgo(m.createdAt)} · seen {m.lastSeenAt ? timeAgo(m.lastSeenAt) : "never"}</span>
                </div>

                <div className="flex flex-wrap items-start gap-3 lg:justify-end">
                  {m.bannedAt ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="max-w-xs text-xs text-danger">{m.banReason || "No reason recorded."}</p>
                      {actor.isAdmin || m.bannedById === actor.id ? (
                        <form action={unbanUser.bind(null, m.id)}><button className="btn btn-sm">Lift suspension</button></form>
                      ) : <span className="text-xs text-muted">An admin can lift this.</span>}
                    </div>
                  ) : (
                    <>
                      {manageable ? (
                        <ActionForm action={setSiteRole} className="flex flex-wrap items-center gap-2" submit="Set role">
                          <input type="hidden" name="userId" value={m.id} />
                          <label className="sr-only" htmlFor={`role-${m.id}`}>Staff role for {m.name}</label>
                          <select key={m.siteRole ?? "MEMBER"} id={`role-${m.id}`} name="role" defaultValue={m.siteRole ?? "MEMBER"} className="input min-h-9 w-auto py-1 text-sm">
                            <option value="MEMBER" disabled={!!m.siteRole && !canDemote}>Member</option>
                            {(["MOD", "ADMIN"] as const).map((r) => (
                              <option key={r} value={r} disabled={!roleOptions.includes(r) && m.siteRole !== r}>{ROLE_LABEL[r]}</option>
                            ))}
                          </select>
                        </ActionForm>
                      ) : null}
                      {canBan(actor, m) ? (
                        <ActionForm action={banUser} className="flex flex-wrap items-center gap-2" submit={<><Icon name="ban" size={14} /> Suspend</>} submitClass="btn btn-sm btn-danger" confirm={`Suspend ${m.name}? They're signed out and can't sign back in until staff lift it.`}>
                          <input type="hidden" name="userId" value={m.id} />
                          <label className="sr-only" htmlFor={`ban-${m.id}`}>Reason for suspending {m.name}</label>
                          <input id={`ban-${m.id}`} name="reason" required maxLength={300} placeholder="Reason" className="input min-h-9 w-40 py-1 text-sm" />
                        </ActionForm>
                      ) : null}
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState title="No members match">Try another name or Discord ID.</EmptyState>
      )}
      <p className="mt-4 text-xs text-muted">Only people who have signed in at least once appear here. Ask someone to sign in before giving them a role.</p>
    </>
  );
}
