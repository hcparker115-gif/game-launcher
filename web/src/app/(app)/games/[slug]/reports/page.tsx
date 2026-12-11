// The team's inbox for player reports: triage, link the fixing build, push to the task board.
import { Fragment } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { Icon } from "@/components/icons";
import { Avatar, timeAgo } from "@/components/ui";
import { updateReport } from "@/app/team-actions";
import { db } from "@/lib/db";
import { getRole } from "@/lib/access";
import { roleAtLeast } from "@/lib/domain";
import { requireUser } from "@/lib/session";

const TABS = { open: ["OPEN"], waiting: ["FIXED"], closed: ["CONFIRMED", "WONTFIX"] } as const;
const STATUS: Record<string, string> = { OPEN: "Open", FIXED: "Fix shipped · waiting on reporter", CONFIRMED: "Fix confirmed", WONTFIX: "Won't fix" };
const KIND: Record<string, string> = { BUG: "Bug", IDEA: "Idea", OTHER: "Other" };

export default async function ReportsPage({ params, searchParams }: PageProps<"/games/[slug]/reports">) {
  const user = await requireUser();
  const { slug } = await params;
  const tabParam = String((await searchParams).tab ?? "open");
  const tab = (tabParam in TABS ? tabParam : "open") as keyof typeof TABS;
  const game = await db.game.findUnique({ where: { slug }, include: { builds: { orderBy: { createdAt: "desc" }, select: { id: true, version: true, scanStatus: true } } } });
  if (!game) notFound();
  const role = await getRole(user.id, { gameId: game.id });
  if (!user.isStaff && !roleAtLeast(role?.role, "CONTRIBUTOR")) notFound();

  // Closed reports are kept 90 days, then dropped.
  await db.report.deleteMany({ where: { gameId: game.id, status: { in: ["CONFIRMED", "WONTFIX"] }, closedAt: { lt: new Date(Date.now() - 90 * 86400_000) } } });

  const [reports, counts] = await Promise.all([
    db.report.findMany({
      where: { gameId: game.id, status: { in: [...TABS[tab]] } },
      include: { user: { select: { id: true, name: true, image: true } }, fixedIn: { select: { version: true } } },
      orderBy: { createdAt: "desc" }, take: 100,
    }),
    db.report.groupBy({ by: ["status"], where: { gameId: game.id }, _count: true }),
  ]);
  const count = (k: keyof typeof TABS) => counts.filter((c) => (TABS[k] as readonly string[]).includes(c.status)).reduce((n, c) => n + c._count, 0);
  const cleanBuilds = game.builds.filter((b) => b.scanStatus === "CLEAN");

  return (
    <div className="space-y-6">
      <div>
        <Link href={`/games/${game.slug}`} className="link text-sm font-semibold">← {game.title}</Link>
        <h1 className="mt-2 text-[length:var(--type-h1)]">Player reports</h1>
        <p className="mt-1 text-muted">Each report is tied to the exact build it came from. Mark it fixed in a newer build and the reporter is asked to check.</p>
      </div>
      <nav className="flex flex-wrap gap-2" aria-label="Report status">
        {(Object.keys(TABS) as (keyof typeof TABS)[]).map((k) => (
          <Link key={k} href={`?tab=${k}`} className={`btn btn-sm ${k === tab ? "btn-primary" : ""}`} aria-current={k === tab ? "page" : undefined}>
            {k === "open" ? "Open" : k === "waiting" ? "Waiting on reporter" : "Closed"} · {count(k)}
          </Link>
        ))}
      </nav>
      <ul className="space-y-4">
        {reports.map((r) => {
          let ctx: [string, unknown][] = [];
          try { ctx = r.context ? Object.entries(JSON.parse(r.context)) : []; } catch { /* ignore */ }
          return (
            <li key={r.id} className="card card-pad">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="tag">{KIND[r.kind] ?? r.kind}</span>
                <span className="tag">v{r.version}</span>
                <span className="pill">{STATUS[r.status] ?? r.status}{r.fixedIn ? ` (v${r.fixedIn.version})` : ""}</span>
                <span className="ml-auto flex items-center gap-2 text-muted"><Avatar name={r.user.name} image={r.user.image} size={22} /><Link href={`/members/${r.user.id}`} className="hover:text-accent">{r.user.name}</Link> · {timeAgo(r.createdAt)}</span>
              </div>
              <p className="mt-3 whitespace-pre-line">{r.happened}</p>
              {r.expected ? <p className="mt-2 whitespace-pre-line text-sm text-muted"><span className="eyebrow">Expected:</span> {r.expected}</p> : null}
              {ctx.length ? (
                <dl className="mono mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-[4px] border border-line p-3 text-xs">
                  {ctx.map(([k, v]) => <Fragment key={k}><dt className="text-muted">{k}</dt><dd className="break-all">{String(v)}</dd></Fragment>)}
                </dl>
              ) : null}
              {r.fixNote ? <p className="mt-2 text-sm">Team note: {r.fixNote}</p> : null}
              <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-line pt-4">
                {r.status === "OPEN" ? (
                  <>
                    <ActionForm action={updateReport} className="flex flex-wrap items-end gap-2" submit={<><Icon name="check" size={13} /> Mark fixed</>} submitClass="btn btn-sm btn-primary">
                      <input type="hidden" name="reportId" value={r.id} />
                      <input type="hidden" name="status" value="FIXED" />
                      <label className="field text-sm"><span className="label">Fixed in</span>
                        <select name="fixedInBuildId" className="input" defaultValue={cleanBuilds[0]?.id}>
                          {cleanBuilds.map((b) => <option key={b.id} value={b.id}>v{b.version}</option>)}
                        </select></label>
                      <label className="field min-w-[200px] flex-1 text-sm"><span className="label">Note to the reporter</span>
                        <input name="note" maxLength={1000} className="input" placeholder="What changed" /></label>
                    </ActionForm>
                    <ActionForm action={updateReport} className="flex items-end gap-2" submit="Won't fix" submitClass="btn btn-sm">
                      <input type="hidden" name="reportId" value={r.id} />
                      <input type="hidden" name="status" value="WONTFIX" />
                      <input name="note" maxLength={1000} className="input min-h-9 py-1 text-sm" placeholder="Why (optional)" aria-label="Why" />
                    </ActionForm>
                    {game.projectId && !r.taskId ? (
                      <ActionForm action={updateReport} submit={<><Icon name="plus" size={13} /> Add to task board</>} submitClass="btn btn-sm">
                        <input type="hidden" name="reportId" value={r.id} />
                        <input type="hidden" name="task" value="1" />
                      </ActionForm>
                    ) : r.taskId ? <span className="pill">On the task board</span> : null}
                  </>
                ) : (
                  <ActionForm action={updateReport} submit="Reopen" submitClass="btn btn-sm">
                    <input type="hidden" name="reportId" value={r.id} />
                    <input type="hidden" name="status" value="OPEN" />
                  </ActionForm>
                )}
              </div>
            </li>
          );
        })}
        {!reports.length ? <li className="card card-pad text-muted">Nothing here.</li> : null}
      </ul>
    </div>
  );
}
