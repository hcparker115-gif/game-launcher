import Link from "next/link";
import { notFound } from "next/navigation";
import { Sparks } from "@/components/art";
import { ActionForm } from "@/components/action-form";
import { Icon } from "@/components/icons";
import { ScanReport } from "@/components/scan-report";
import { ArtworkPanel } from "@/components/artwork-panel";
import { Avatar, CoverArt, fmtBytes, ScanBadge, timeAgo, UserArt } from "@/components/ui";
import { PublishButton, RemoveBuildButton } from "@/components/game-actions";
import { approveRelease, overrideScan, rejectRelease } from "@/app/actions";
import { removeArt } from "@/app/art-actions";
import { canEditArt } from "@/lib/artwork";
import { restoreGame, setGameCover, takeDownGame, toggleFeatured } from "@/app/staff-actions";
import { db } from "@/lib/db";
import { canViewGame, downloadAllowance, getRole } from "@/lib/access";
import { COVER_LIBRARY } from "@/lib/art";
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
  // Staff can open any game, so they can review release requests and takedowns.
  if (!game || !(user.isStaff || (await canViewGame(user.id, game)))) notFound();

  const role = await getRole(user.id, { gameId: game.id });
  const isAdmin = roleAtLeast(role?.role, "ADMIN");
  // Game admins request releases; staff (mods and up) release directly.
  const canRelease = isAdmin || user.isStaff;
  const publishLabel = (v: string) => (user.isStaff ? `Publish v${v}` : `Request release of v${v}`);
  const canUpload = roleAtLeast(role?.role, "CONTRIBUTOR");
  const isTester = user.isStaff || roleAtLeast(role?.role, "TESTER");
  const canEditCover = isAdmin || user.isAdmin;
  // Same rule the upload API uses (taken-down games: site admins only).
  const canEditArtwork = await canEditArt(user, { type: "game", gameId: game.id });
  const liveArt = ([["Thumbnail", game.thumbArtId], ["Banner", game.bannerArtId], ["Side banner", game.sideArtId]] as const).filter(([, id]) => id);
  const pendingBuild = game.pendingBuildId ? game.builds.find((b) => b.id === game.pendingBuildId) ?? null : null;
  const latest = game.builds[0] ?? null;
  const latestClean = game.builds.find((b) => b.scanStatus === "CLEAN") ?? null;
  // The public release is whatever staff approved; it is still re-verified by the scanner.
  const released = game.status === "PUBLISHED" ? game.builds.find((b) => b.id === game.releasedBuildId && b.scanStatus === "CLEAN") ?? null : null;
  // Members with tester+ may grab the newest clean candidate; everyone else only gets the release.
  const downloadBuild = game.takenDownAt && !user.isStaff ? null : released ?? (isTester ? latestClean : null);
  const candidate = latest && latest.id !== released?.id ? latest : null;
  const hasQuarantine = game.builds.some((b) => b.scanStatus === "QUARANTINED");
  const allowance = role ? await downloadAllowance(user.id, role.keyId) : { allowed: true, remaining: null };
  const tools = parseJsonList(game.aiTools);
  const tags = parseJsonList(game.tags);
  const currentArt = game.coverUrl?.startsWith("art:") ? game.coverUrl.slice(4) : "";

  const contributors = new Map<string, { name: string | null; image: string | null; role: string }>();
  contributors.set(game.owner.id, { name: game.owner.name, image: game.owner.image, role: "Owner" });
  for (const m of [...(game.project?.members ?? []), ...game.members]) {
    if (!contributors.has(m.userId)) contributors.set(m.userId, { name: m.user.name, image: m.user.image, role: m.role.toLowerCase() });
  }

  return (
    <div className="space-y-8">
      {game.takenDownAt ? (
        <section role="alert" className="card card-pad border-l-4 border-l-[var(--danger)] bg-danger-bg">
          <p className="eyebrow text-danger">Taken down by Reef staff {timeAgo(game.takenDownAt)}</p>
          <p className="mt-2">{game.takedownReason || "No reason given."}</p>
          <p className="mt-1 text-sm text-muted">The game is hidden from Discover and nobody outside staff can download it.</p>
          {user.isStaff ? (
            <form action={restoreGame.bind(null, game.id)} className="mt-4"><button className="btn btn-sm"><Icon name="check" size={14} /> Restore game</button></form>
          ) : null}
        </section>
      ) : null}

      <section data-art-hover className="card bracket group relative overflow-hidden bg-[#080f1a]">
        <div className="absolute inset-0 -z-10">
          {game.bannerArtId ? (
            <UserArt id={game.bannerArtId} kind="BANNER" sizes="(min-width: 1480px) 1240px, 100vw" priority />
          ) : (
            <CoverArt game={game} sizes="(min-width: 1480px) 1240px, 100vw" video="loop" priority />
          )}
          <Sparks />
          <div className="scrim absolute inset-0" />
        </div>
        <div className="relative flex min-h-[400px] flex-col justify-end p-7 text-[var(--on-art)] sm:p-11">
          <p className="kicker mb-4"><Icon name="folder" size={14} /> {game.project?.name ?? game.owner.name}</p>
          <h1 className="display silver max-w-2xl text-[length:var(--type-hero)]">{game.title}</h1>
          <p className="mt-3 max-w-lg text-lg">{game.tagline}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            {downloadBuild && allowance.allowed ? (
              <a href={`/api/builds/${downloadBuild.id}/download`} className="btn btn-primary btn-lg">
                <Icon name="download" /> Download v{downloadBuild.version}{downloadBuild.id !== released?.id ? " (test build)" : ""}
              </a>
            ) : (
              <span className="btn btn-lg btn-on-art" aria-disabled="true">
                <Icon name="lock" /> {game.takenDownAt ? "Taken down" : !allowance.allowed ? "Daily download limit reached" : latestClean ? "Not released yet" : "No clean build yet"}
              </span>
            )}
            {game.repoUrl ? (
              <a href={game.repoUrl} className="btn btn-lg btn-on-art" rel="noopener noreferrer" target="_blank">
                <Icon name="git" /> Source
              </a>
            ) : null}
          </div>
          {allowance.remaining != null ? <p className="mono mt-3 text-xs">{allowance.remaining} download(s) left today on your key</p> : null}
          <p className="mono absolute bottom-5 right-6 flex items-center gap-2 rounded-[3px] border border-[rgb(243_247_255/.3)] bg-[rgb(9_14_23/.7)] px-2 py-1 text-xs uppercase">
            {game.featuredAt ? <span className="text-[var(--ember)]">Featured ·</span> : null}
            {game.status !== "PUBLISHED" ? <span className="text-warning">{game.status}</span> : null} {released ? `v${released.version}` : "unreleased"}
          </p>
        </div>
      </section>

      {canRelease || canUpload ? (
        <div className="card flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <p className="text-sm text-muted">You&apos;re <strong className="text-text">{role ? role.role.toLowerCase() : "Reef staff"}</strong> on this game.</p>
          <div className="flex flex-wrap gap-2">
            {canUpload ? <Link href={`/upload/${game.slug}`} className="btn btn-sm"><Icon name="upload" size={14} /> Upload build</Link> : null}
            {isAdmin ? <Link href={`/keys?game=${game.id}`} className="btn btn-sm"><Icon name="key" size={14} /> Access keys</Link> : null}
            {canRelease && game.status !== "PUBLISHED" && !pendingBuild && !game.takenDownAt ? (
              <PublishButton gameId={game.id} buildId={latestClean?.id ?? null} label={latestClean ? publishLabel(latestClean.version) : "Publish to The Pod"} disabledReason={!latestClean ? "Needs a Clean build" : hasQuarantine ? "Remove quarantined builds first" : null} />
            ) : null}
          </div>
        </div>
      ) : null}

      {pendingBuild ? (
        <section className="card card-pad border-l-4 border-l-[var(--warning)]" aria-label="Release review">
          <p className="eyebrow">Waiting for staff approval</p>
          <p className="mt-2">
            v{pendingBuild.version} was sent for release review {game.reviewRequestedAt ? timeAgo(game.reviewRequestedAt) : ""}.
            {user.isStaff ? " Download it, test it, then approve or send it back." : " Reef staff check every release by hand before players can download it."}
          </p>
          {user.isStaff ? (
            <div className="mt-4 flex flex-wrap items-start gap-3">
              <a href={`/api/builds/${pendingBuild.id}/download`} className="btn btn-sm"><Icon name="download" size={14} /> Download to test</a>
              <form action={approveRelease.bind(null, game.id, pendingBuild.id)}><button className="btn btn-sm btn-primary"><Icon name="check" size={14} /> Approve &amp; release</button></form>
              <form action={rejectRelease.bind(null, game.id, pendingBuild.id)} className="flex flex-wrap gap-2">
                <input name="note" className="input min-h-9 min-w-[220px] py-1 text-sm" placeholder="Reason for sending it back" maxLength={500} aria-label="Reason for sending it back" />
                <button className="btn btn-sm btn-danger">Send back</button>
              </form>
            </div>
          ) : null}
        </section>
      ) : game.reviewNote && canRelease ? (
        <section className="card card-pad text-sm" aria-label="Review note">
          <p className="eyebrow">Last release request was sent back</p>
          <p className="mt-2">{game.reviewNote}</p>
        </section>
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
                    {b.id === pendingBuild?.id ? <span className="pill badge-pending">In review</span> : null}
                    {b.approvedAt && b.id !== released?.id ? <span className="pill">Approved</span> : null}
                    <ScanBadge status={b.scanStatus} />
                    {b.scanOverrideAt && b.scanStatus === "CLEAN" && !b.lastVerifiedAt ? (
                      <span className="pill badge-pending" title="ClamAV/YARA weren't available. The built-in checks passed and a site admin allowed it.">Admin-allowed · partial scan</span>
                    ) : null}
                    <span className="mono text-xs text-muted">{timeAgo(b.createdAt)}</span>
                    {user.isAdmin && b.scanStatus === "ERROR" && !b.findings.some((f) => f.severity === "MALICIOUS" || f.severity === "POLICY") ? (
                      <form action={overrideScan.bind(null, b.id)}><button className="btn btn-sm btn-primary">Allow without full scan</button></form>
                    ) : null}
                    {canRelease && !game.takenDownAt && b.scanStatus === "CLEAN" && b.id !== released?.id && b.id !== pendingBuild?.id ? (
                      <PublishButton gameId={game.id} buildId={b.id} label={user.isStaff || b.approvedAt ? "Make release" : "Request release"} disabledReason={hasQuarantine ? "Remove quarantined builds first" : null} />
                    ) : null}
                    {isAdmin ? <RemoveBuildButton buildId={b.id} version={b.version} isRelease={b.id === released?.id} /> : null}
                  </div>
                </li>
              ))}
              {!game.builds.length ? <li className="py-4 text-muted">No releases yet.</li> : null}
            </ul>
          </section>

          {canEditArtwork ? (
            <ArtworkPanel
              target={{ type: "game", gameId: game.id }}
              autoApprove={user.isStaff}
              title="Game artwork"
              intro="Add your own thumbnail, banner and side banner. They replace the Reef art on your card and this page."
            />
          ) : null}
        </div>

        <div className="space-y-5 max-lg:order-1">
          {game.sideArtId ? (
            <div className="card bracket relative aspect-[2/3] overflow-hidden">
              <UserArt id={game.sideArtId} kind="SIDEBAR" sizes="(min-width: 1024px) 420px, 100vw" alt={`${game.title} poster`} />
            </div>
          ) : null}
          {released ? <ScanReport build={released} title={`Release v${released.version} scan`} /> : null}
          {candidate && (isTester || !released) ? <ScanReport build={candidate} title={`Candidate v${candidate.version} scan`} /> : null}
          {!released && !candidate ? <ScanReport build={null} /> : null}

          {canEditCover ? (
            <section className="card card-pad">
              <h2>Cover art</h2>
              <p className="mt-1 text-sm text-muted">Pick a Reef painting. Some covers play a short clip when people hover the card. An approved custom thumbnail (under Game artwork) shows instead.</p>
              <ActionForm action={setGameCover} className="mt-4 flex flex-wrap items-end gap-2" submit="Save cover">
                <input type="hidden" name="gameId" value={game.id} />
                <label className="field min-w-0 flex-1 text-sm">
                  <span className="label">Cover</span>
                  <select key={currentArt} name="art" defaultValue={currentArt} className="input">
                    <option value="">Default (sapphire lamp)</option>
                    {COVER_LIBRARY.map((a) => <option key={a.id} value={a.id}>{a.label}{a.video ? " · animated" : ""}</option>)}
                  </select>
                </label>
              </ActionForm>
            </section>
          ) : null}

          {user.isStaff && (!game.takenDownAt || liveArt.length) ? (
            <section className="card card-pad border-t-[3px] border-t-[var(--ember)]" aria-label="Staff tools">
              <h2>Staff tools</h2>
              <div className="mt-4 space-y-4">
                {user.isAdmin && game.status === "PUBLISHED" && !game.takenDownAt ? (
                  <form action={toggleFeatured.bind(null, game.id)}>
                    <button className="btn btn-sm"><Icon name="star" size={14} /> {game.featuredAt ? "Remove from featured" : "Feature on Discover"}</button>
                  </form>
                ) : null}
                {liveArt.map(([label, id]) => (
                  <form key={label} action={removeArt.bind(null, id!, "APPROVED")}>
                    <button className="btn btn-sm"><Icon name="image" size={14} /> Take down custom {label.toLowerCase()}</button>
                  </form>
                ))}
                {!game.takenDownAt ? (
                  <ActionForm action={takeDownGame} className="flex flex-wrap items-end gap-2" submit={<><Icon name="eyeOff" size={14} /> Take down</>} submitClass="btn btn-sm btn-danger" confirm={`Take ${game.title} down? It disappears from Discover and downloads stop until staff restore it.`}>
                    <input type="hidden" name="gameId" value={game.id} />
                    <label className="field min-w-0 flex-1 text-sm">
                      <span className="label">Reason (the team sees this)</span>
                      <input name="reason" required maxLength={300} className="input" placeholder="e.g. Broken build, rule violation" />
                    </label>
                  </ActionForm>
                ) : null}
              </div>
            </section>
          ) : null}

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
                    <Link href={`/members/${id}`} className="font-semibold hover:text-accent">{c.name}</Link>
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
