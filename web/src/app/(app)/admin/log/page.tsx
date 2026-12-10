import Link from "next/link";
import { Avatar, EmptyState, fmtBytes, PageHeader, timeAgo } from "@/components/ui";
import { db } from "@/lib/db";
import { requireStaffPage } from "@/lib/session";

export const metadata = { title: "Site log" };

const PER_PAGE = 50;
const DAY = 86_400_000;

const KIND_LABEL: Record<string, string> = {
  "user.signin": "Sign-in",
  "art.submitted": "Art submitted",
  "art.approved": "Art approved",
  "art.rejected": "Art sent back",
  "art.removed": "Art removed",
  "staff.art_removed": "Art taken down",
  "game.created": "Game created",
  "game.published": "Released",
  "game.review_requested": "Review requested",
  "game.review_rejected": "Sent back",
  "build.uploaded": "Upload",
  "build.clean": "Scan clean",
  "build.quarantined": "Quarantined",
  "build.deleted": "Build removed",
  "build.admin_deleted": "Admin delete",
  "build.rescan": "Rescan",
  "build.scan_override": "Scan override",
  "project.created": "Project created",
  "key.redeemed": "Key redeemed",
  "staff.role": "Staff role",
  "staff.ban": "Suspended",
  "staff.unban": "Unsuspended",
  "staff.takedown": "Taken down",
  "staff.restore": "Restored",
  "staff.feature": "Featured",
  "staff.announcement": "Announcement",
};
const ALERT = new Set(["build.quarantined", "build.scan_override", "build.admin_deleted", "game.review_rejected", "staff.ban", "staff.takedown", "staff.role", "art.rejected", "staff.art_removed"]);

/** Rolling windows for the stat cards (request time, server side). */
function statWindows() {
  const now = Date.now();
  return { since24h: new Date(now - DAY), since7d: new Date(now - 7 * DAY) };
}

function stamp(d: Date) {
  return d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

/** Site admins only: every recorded action and every download, newest first. */
export default async function SiteLogPage({ searchParams }: PageProps<"/admin/log">) {
  await requireStaffPage();

  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const tab = one(sp.tab) === "downloads" ? "downloads" : "activity";
  const who = one(sp.user);
  const kind = one(sp.kind);
  const page = Math.max(1, Number.parseInt(one(sp.page), 10) || 1);
  const skip = (page - 1) * PER_PAGE;

  const { since24h, since7d } = statWindows();
  const [dl24, dl7, signins24, active7, users] = await Promise.all([
    db.download.count({ where: { createdAt: { gte: since24h } } }),
    db.download.count({ where: { createdAt: { gte: since7d } } }),
    db.activity.count({ where: { kind: "user.signin", createdAt: { gte: since24h } } }),
    db.activity.groupBy({ by: ["actorId"], where: { createdAt: { gte: since7d } } }).then((r) => r.length),
    db.user.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);

  const activityWhere = { ...(who ? { actorId: who } : {}), ...(kind ? { kind } : {}) };
  const downloadWhere = who ? { userId: who } : {};

  const [rows, total] =
    tab === "activity"
      ? await Promise.all([
          db.activity.findMany({
            where: activityWhere,
            include: { actor: true, game: { select: { title: true, slug: true } }, project: { select: { name: true, slug: true } } },
            orderBy: { createdAt: "desc" },
            skip,
            take: PER_PAGE,
          }),
          db.activity.count({ where: activityWhere }),
        ])
      : [null, await db.download.count({ where: downloadWhere })];
  const downloads =
    tab === "downloads"
      ? await db.download.findMany({
          where: downloadWhere,
          include: { user: true, build: { include: { game: { select: { title: true, slug: true } } } }, key: { select: { prefix: true, label: true } } },
          orderBy: { createdAt: "desc" },
          skip,
          take: PER_PAGE,
        })
      : null;
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));

  const href = (over: Record<string, string | number>) => {
    const q = new URLSearchParams();
    const merged = { tab, user: who, kind, page: 1, ...over };
    for (const [k, v] of Object.entries(merged)) if (v && !(k === "page" && v === 1) && !(k === "tab" && v === "activity")) q.set(k, String(v));
    const s = q.toString();
    return `/admin/log${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <PageHeader eyebrow="Safety" title="Site log" sub="Everything members do on The Reef, and every download. Only Reef staff (owner, admins and mods) can see this page." />

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ["Downloads · 24h", dl24],
          ["Downloads · 7d", dl7],
          ["Sign-ins · 24h", signins24],
          ["Active members · 7d", active7],
        ].map(([label, n]) => (
          <div key={label} className="card px-4 py-3">
            <p className="eyebrow">{label}</p>
            <p className="display mt-1 text-3xl">{n}</p>
          </div>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <nav className="flex gap-2" aria-label="Log type">
          <Link href={href({ tab: "activity", kind: "" })} className={`btn btn-sm ${tab === "activity" ? "btn-primary" : ""}`} aria-current={tab === "activity" ? "page" : undefined}>Activity</Link>
          <Link href={href({ tab: "downloads", kind: "" })} className={`btn btn-sm ${tab === "downloads" ? "btn-primary" : ""}`} aria-current={tab === "downloads" ? "page" : undefined}>Downloads</Link>
        </nav>
        <form className="flex flex-wrap items-end gap-2" action="/admin/log">
          {tab === "downloads" ? <input type="hidden" name="tab" value="downloads" /> : null}
          <label className="field text-sm">
            <span className="label">Member</span>
            <select name="user" defaultValue={who} className="input h-9 text-sm">
              <option value="">Everyone</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.name ?? u.id}</option>)}
            </select>
          </label>
          {tab === "activity" ? (
            <label className="field text-sm">
              <span className="label">Type</span>
              <select name="kind" defaultValue={kind} className="input h-9 text-sm">
                <option value="">All types</option>
                {Object.entries(KIND_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
            </label>
          ) : null}
          <button className="btn btn-sm">Filter</button>
          {who || kind ? <Link href={href({ user: "", kind: "" })} className="link text-sm">Clear</Link> : null}
        </form>
      </div>

      {tab === "activity" ? (
        rows?.length ? (
          <section className="card">
            <ul>
              {rows.map((a) => (
                <li key={a.id} className="row-line flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3">
                  <span className="mono w-28 shrink-0 text-xs text-muted" title={a.createdAt.toISOString()}>{stamp(a.createdAt)}</span>
                  <span className={`pill shrink-0 ${ALERT.has(a.kind) ? "badge-quarantined" : "badge-info"}`}>{KIND_LABEL[a.kind] ?? a.kind}</span>
                  <span className="flex min-w-0 flex-1 items-center gap-2">
                    <Avatar name={a.actor.name} image={a.actor.image} size={24} />
                    <Link href={href({ user: a.actorId })} className="font-semibold hover:text-accent">{a.actor.name ?? "Unknown"}</Link>
                    <span className="min-w-0 truncate text-muted">{a.summary}</span>
                  </span>
                  {a.game ? <Link href={`/games/${a.game.slug}`} className="link text-sm">{a.game.title}</Link> : a.project ? <Link href={`/projects/${a.project.slug}`} className="link text-sm">{a.project.name}</Link> : null}
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <EmptyState title="Nothing logged yet">Sign-ins, uploads, releases, scans and key use show up here.</EmptyState>
        )
      ) : downloads?.length ? (
        <>
          <section className="card overflow-x-auto max-md:hidden">
            <table className="data min-w-[760px]">
              <thead><tr><th>When</th><th>Member</th><th>Game</th><th>Via key</th><th>Size</th></tr></thead>
              <tbody>
                {downloads.map((d) => (
                  <tr key={d.id}>
                    <td className="mono text-xs" title={d.createdAt.toISOString()}>{stamp(d.createdAt)}<p className="text-muted">{timeAgo(d.createdAt)}</p></td>
                    <td>
                      <Link href={href({ user: d.userId })} className="font-semibold hover:text-accent">{d.user.name}</Link>
                      <p className="mono text-xs text-muted">{d.user.discordId ?? "no Discord"}</p>
                    </td>
                    <td><Link href={`/games/${d.build.game.slug}`} className="hover:text-accent">{d.build.game.title}</Link> <span className="tag">v{d.build.version}</span></td>
                    <td className="mono text-xs">{d.key ? `${d.key.prefix}… ${d.key.label}` : "—"}</td>
                    <td className="mono text-xs">{fmtBytes(d.build.sizeBytes)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <ul className="card md:hidden">
            {downloads.map((d) => (
              <li key={d.id} className="row-line px-4 py-3">
                <p className="font-semibold">{d.user.name} <span className="font-normal text-muted">downloaded</span> {d.build.game.title} v{d.build.version}</p>
                <p className="mono text-xs text-muted">{stamp(d.createdAt)}{d.key ? ` · key ${d.key.prefix}…` : ""}</p>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <EmptyState title="No downloads yet">Every download of a game build is recorded here.</EmptyState>
      )}

      {pages > 1 ? (
        <nav className="mt-5 flex items-center justify-between text-sm" aria-label="Pages">
          {page > 1 ? <Link href={href({ page: page - 1 })} className="btn btn-sm">Newer</Link> : <span />}
          <span className="mono text-muted">Page {page} of {pages} · {total} entries</span>
          {page < pages ? <Link href={href({ page: page + 1 })} className="btn btn-sm">Older</Link> : <span />}
        </nav>
      ) : null}
    </>
  );
}
