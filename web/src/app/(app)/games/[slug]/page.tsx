import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/icons";
import { ScanReport } from "@/components/scan-report";
import { Avatar, coverStyle, fmtBytes, ScanBadge, timeAgo } from "@/components/ui";
import { PublishButton, RemoveBuildButton } from "@/components/game-actions";
import { db } from "@/lib/db";
import { canViewGame, downloadAllowance, getRole } from "@/lib/access";
import { parseJsonList, roleAtLeast } from "@/lib/domain";
import { requireUser } from "@/lib/session";

export default async function GamePage({ params }: PageProps<"/games/[slug]">) {
  const user = await requireUser();
  const { slug } = await params;
  const game = await db.game.findUnique({
    where: { slug },
    include: {
      owner: true,
      project: { include: { members: { include: { user: true } }, owner: true } },
      members: { include: { user: true } },
      builds: { orderBy: { createdAt: "desc" }, include: { steps: { orderBy: { order: "asc" } }, findings: true } },
    },
  });
  if (!game || !(await canViewGame(user.id, game))) notFound();

  const role = await getRole(user.id, { gameId: game.id });
  const isAdmin = roleAtLeast(role?.role, "ADMIN");
  const canUpload = roleAtLeast(role?.role, "CONTRIBUTOR");
  const isTester = roleAtLeast(role?.role, "TESTER");
  const latest = game.builds[0] ?? null;
  const latestClean = game.builds.find((b) => b.scanStatus === "CLEAN") ?? null;
  // The public release is whatever an admin promoted; it is still re-verified by the scanner.
  const released = game.status === "PUBLISHED" ? game.builds.find((b) => b.id === game.releasedBuildId && b.scanStatus === "CLEAN") ?? null : null;
  // Members with tester+ may grab the newest clean candidate; everyone else only gets the release.
  const downloadBuild = released ?? (isTester ? latestClean : null);
  const candidate = latest && latest.id !== released?.id ? latest : null;
  const hasQuarantine = game.builds.some((b) => b.scanStatus === "QUARANTINED");
  const allowance = role ? await downloadAllowance(user.id, role.keyId) : { allowed: true, remaining: null };
  const tools = parseJsonList(game.aiTools);
  const tags = parseJsonList(game.tags);

  const contributors = new Map<string, { name: string | null; image: string | null; role: string }>();
  contributors.set(game.owner.id, { name: game.owner.name, image: game.owner.image, role: "Owner" });
  for (const m of [...(game.project?.members ?? []), ...game.members]) {
    if (!contributors.has(m.userId)) contributors.set(m.userId, { name: m.user.name, image: m.user.image, role: m.role.toLowerCase() });
  }

  return (
    <div className="space-y-8">
      <section className="cover grain relative overflow-hidden rounded-[var(--radius-feature)]" style={coverStyle(game)}>
        <div className="scrim absolute inset-0" />
        <div className="relative flex min-h-[360px] flex-col justify-end p-8 text-[var(--on-art)] sm:p-11">
          <p className="mono mb-4 flex items-center gap-2 text-xs uppercase tracking-[.14em]">
            <Icon name="folder" size={16} /> {game.project?.name ?? game.owner.name}
          </p>
          <h1 className="display max-w-2xl text-[length:var(--type-hero)] uppercase">{game.title}</h1>
          <p className="mt-3 max-w-lg text-lg">{game.tagline}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            {downloadBuild && allowance.allowed ? (
              <a href={`/api/builds/${downloadBuild.id}/download`} className="btn btn-primary btn-lg">
                <Icon name="download" /> Download v{downloadBuild.version}{downloadBuild.id !== released?.id ? " (test build)" : ""}
              </a>
            ) : (
              <span className="btn btn-lg bg-black/50" aria-disabled="true">
                <Icon name="lock" /> {!allowance.allowed ? "Daily download limit reached" : latestClean ? "Not released yet" : "No clean build yet"}
              </span>
            )}
            {game.repoUrl ? (
              <a href={game.repoUrl} className="btn btn-lg border-white/40 bg-black/40 text-[var(--on-art)]" rel="noopener noreferrer" target="_blank">
                <Icon name="git" /> Source
              </a>
            ) : null}
          </div>
          {allowance.remaining != null ? <p className="mono mt-3 text-xs">{allowance.remaining} download(s) left today on your key</p> : null}
          <p className="mono absolute bottom-5 right-6 flex items-center gap-2 rounded bg-black/60 px-2 py-1 text-xs uppercase">
            {game.status !== "PUBLISHED" ? <span className="text-warning">{game.status}</span> : null} {released ? `v${released.version}` : "unreleased"}
          </p>
        </div>
      </section>

      {isAdmin || canUpload ? (
        <div className="card flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <p className="text-sm text-muted">You&apos;re <strong className="text-text">{role?.role.toLowerCase()}</strong> on this game.</p>
          <div className="flex flex-wrap gap-2">
            {canUpload ? <Link href={`/upload/${game.slug}`} className="btn btn-sm"><Icon name="upload" size={14} /> Upload build</Link> : null}
            {isAdmin ? <Link href={`/keys?game=${game.id}`} className="btn btn-sm"><Icon name="key" size={14} /> Access keys</Link> : null}
            {isAdmin && game.status !== "PUBLISHED" ? (
              <PublishButton gameId={game.id} buildId={latestClean?.id ?? null} label={latestClean ? `Publish v${latestClean.version}` : "Publish to The Pod"} disabledReason={!latestClean ? "Needs a Clean build" : hasQuarantine ? "Remove quarantined builds first" : null} />
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[1.65fr_.9fr]">
        <div className="space-y-5 max-lg:order-2">
          <section className="card card-pad">
            <h2>About the game</h2>
            <div className="mt-3 space-y-3 whitespace-pre-line text-lg leading-relaxed">{game.description || game.tagline}</div>
            <div className="mt-6 border-t border-line pt-5">
              <p className="eyebrow mb-3">Built with</p>
              <div className="flex flex-wrap gap-2">
                {tools.map((t) => <span key={t} className="tag">{t}</span>)}
                {tags.map((t) => <span key={t} className="tag capitalize">#{t}</span>)}
              </div>
            </div>
          </section>

          <section className="card card-pad">
            <h2>Releases</h2>
            <ul className="mt-4">
              {game.builds.map((b) => (
                <li key={b.id} className="row-line flex flex-wrap items-start justify-between gap-3 py-4">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2">
                      <span className="tag">v{b.version}</span>
                      <span className="font-semibold">{b.fileName}</span>
                      <span className="mono text-xs text-muted">{fmtBytes(b.sizeBytes)}</span>
                    </p>
                    {b.notes ? <p className="mt-2 text-muted">{b.notes}</p> : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    {b.id === released?.id ? <span className="pill badge-clean">Current release</span> : null}
                    <ScanBadge status={b.scanStatus} />
                    <span className="mono text-xs text-muted">{timeAgo(b.createdAt)}</span>
                    {isAdmin && b.scanStatus === "CLEAN" && b.id !== released?.id ? (
                      <PublishButton gameId={game.id} buildId={b.id} label="Make release" disabledReason={hasQuarantine ? "Remove quarantined builds first" : null} />
                    ) : null}
                    {isAdmin ? <RemoveBuildButton buildId={b.id} version={b.version} isRelease={b.id === released?.id} /> : null}
                  </div>
                </li>
              ))}
              {!game.builds.length ? <li className="py-4 text-muted">No releases yet.</li> : null}
            </ul>
          </section>
        </div>

        <div className="space-y-5 max-lg:order-1">
          {released ? <ScanReport build={released} title={`Release v${released.version} scan`} /> : null}
          {candidate && (isTester || !released) ? <ScanReport build={candidate} title={`Candidate v${candidate.version} scan`} /> : null}
          {!released && !candidate ? <ScanReport build={null} /> : null}
          <section className="card card-pad">
            <div className="flex items-center justify-between">
              <h2>Contributors</h2>
              {game.project ? <Link href={`/projects/${game.project.slug}`} className="link text-sm font-semibold">View project</Link> : null}
            </div>
            <ul className="mt-3">
              {[...contributors.entries()].map(([id, c]) => (
                <li key={id} className="row-line flex items-center gap-3 py-3">
                  <Avatar name={c.name} image={c.image} size={34} />
                  <div>
                    <p className="font-semibold">{c.name}</p>
                    <p className="text-sm capitalize text-muted">{c.role}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
