// Game-page pieces for the launcher add-ons (Dec 2026): First Move, gameplay
// stills, News (devlogs & patch notes), works-on badges and accessibility.
import { ActionForm } from "@/components/action-form";
import { Icon, type IconName } from "@/components/icons";
import { LaunchPrefs } from "@/components/launch-prefs";
import { timeAgo } from "@/components/ui";
import { createPost, deletePost, voteDevice } from "@/app/addon-actions";
import { db } from "@/lib/db";
import { ACCESS_TAGS, DEVICE_LEVELS, DEVICES, deviceSummary, parseAccess, parseDevices, parseFirstMove, parseSupports, roundTime } from "@/lib/addons";
import { artworkSrc, STILL_KINDS } from "@/lib/artwork-spec";

type AddonBuild = { id: string; version: string; createdAt: Date; firstMove: string; supports: string; devices: string; access: string };

const levelTone = { ready: "text-success border-[color-mix(in_srgb,var(--success)_45%,transparent)]", playable: "text-warning border-[color-mix(in_srgb,var(--warning)_45%,transparent)]", no: "text-muted border-line" } as const;

// ---------- First Move ----------

export function FirstMoveCard({ build, userId, slug }: { build: AddonBuild; userId: string; slug: string }) {
  const fm = parseFirstMove(build.firstMove);
  const supports = parseSupports(build.supports);
  if (!fm && !supports.length) return null;
  const time = roundTime(fm);
  return (
    <section className="card card-pad" aria-labelledby="first-move">
      <h2 id="first-move">First move</h2>
      {time ? <p className="mt-2 flex flex-wrap gap-2"><span className="pill badge-info"><Icon name="clock" size={12} /> {time}</span><span className="pill">team estimate</span></p> : null}
      {fm?.goal ? <p className="mt-3 font-semibold">{fm.goal}</p> : null}
      {fm?.controls.length ? (
        <ul className="mt-3 space-y-2">
          {fm.controls.map(([k, a], n) => (
            <li key={n} className="flex items-center gap-3 rounded-[4px] bg-surface-2 px-3 py-2 text-sm">
              <span className="mono min-w-[96px] text-xs text-accent">{k}</span><span>{a}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <LaunchPrefs userId={userId} slug={slug} supports={supports} />
    </section>
  );
}

/** "One dive · about 3–5 min" for the hero, or nothing. */
export function RoundTimeChip({ build }: { build: AddonBuild | null }) {
  const t = build ? roundTime(parseFirstMove(build.firstMove)) : null;
  return t ? <p className="mono mt-3 flex items-center gap-1.5 text-xs"><Icon name="clock" size={13} /> {t}</p> : null;
}

// ---------- Gameplay stills ----------

export async function GameplayStills({ gameId, release }: { gameId: string; release: { createdAt: Date; version: string } | null }) {
  const stills = await db.artwork.findMany({ where: { gameId, kind: { in: [...STILL_KINDS] }, status: "APPROVED" }, orderBy: { kind: "asc" } });
  if (!stills.length) return null;
  return (
    <section className="card card-pad" aria-labelledby="stills-title">
      <h2 id="stills-title">Gameplay</h2>
      <p className="mt-1 text-sm text-muted">Real frames from the game, not cover art.</p>
      <div className={`mt-4 grid gap-4 ${stills.length > 1 ? "sm:grid-cols-2" : ""}`}>
        {stills.map((s, n) => {
          const stale = !!release && s.createdAt < release.createdAt;
          return (
            <figure key={s.id} className={n === 0 && stills.length === 3 ? "sm:col-span-2" : ""}>
              <a href={artworkSrc(s.id, 1920)} target="_blank" rel="noopener" className="block overflow-hidden rounded-[4px] border border-line">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={artworkSrc(s.id, n === 0 && stills.length === 3 ? 1920 : 1280)} alt={s.caption || "Gameplay still"} loading="lazy" className="aspect-video w-full object-cover" />
              </a>
              <figcaption className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                {s.caption ? <span>{s.caption}</span> : null}
                {stale ? <span className="pill badge-pending" title="Uploaded before the current release. The team may want to replace it.">From before v{release!.version}</span> : null}
              </figcaption>
            </figure>
          );
        })}
      </div>
    </section>
  );
}

// ---------- News: devlogs & patch notes ----------

export async function NewsSection({ game, isTeam, viewerId, isAdmin, builds }: {
  game: { id: string }; isTeam: boolean; viewerId: string; isAdmin: boolean; builds: { id: string; version: string; scanStatus: string }[];
}) {
  const posts = await db.post.findMany({ where: { gameId: game.id }, include: { author: { select: { name: true } }, build: { select: { version: true } } }, orderBy: { createdAt: "desc" }, take: 20 });
  if (!posts.length && !isTeam) return null;
  return (
    <section id="news" className="card card-pad scroll-mt-24" aria-labelledby="news-title">
      <h2 id="news-title">News</h2>
      {posts.length ? (
        <ul className="mt-4 space-y-5">
          {posts.map((p) => (
            <li key={p.id} className="row-line pt-4 first:border-t-0 first:pt-0">
              <p className="flex flex-wrap items-center gap-2 text-xs">
                <span className={`pill ${p.kind === "PATCH" ? "badge-info" : ""}`}>{p.kind === "PATCH" ? `Patch notes${p.build ? ` · v${p.build.version}` : ""}` : "Devlog"}</span>
                <span className="mono text-muted">{p.author.name} · {timeAgo(p.createdAt)}</span>
              </p>
              <h3 className="mt-2 text-lg font-semibold">{p.title}</h3>
              <div className="mt-1 whitespace-pre-line leading-relaxed text-muted">{p.body}</div>
              {p.authorId === viewerId || isAdmin ? (
                <form action={deletePost.bind(null, p.id)} className="mt-2"><button className="link text-xs text-muted">Delete post</button></form>
              ) : null}
            </li>
          ))}
        </ul>
      ) : <p className="mt-2 text-sm text-muted">No posts yet. Followers get each post in their Inbox.</p>}
      {isTeam ? (
        <details className="mt-5 border-t border-line pt-4">
          <summary className="link inline-flex cursor-pointer list-none items-center gap-1 text-sm font-semibold [&::-webkit-details-marker]:hidden"><Icon name="plus" size={14} /> Write a post</summary>
          <ActionForm action={createPost} className="mt-3 grid gap-3 text-sm" submit="Post" submitClass="btn btn-sm btn-primary justify-self-start">
            <input type="hidden" name="gameId" value={game.id} />
            <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
              <label className="field"><span className="label">Kind</span>
                <select name="kind" className="input" defaultValue="PATCH"><option value="PATCH">Patch notes</option><option value="DEVLOG">Devlog</option></select></label>
              <label className="field"><span className="label">For build (patch notes)</span>
                <select name="buildId" className="input" defaultValue={builds.find((b) => b.scanStatus === "CLEAN")?.id ?? ""}>
                  <option value="">None</option>
                  {builds.filter((b) => b.scanStatus === "CLEAN").map((b) => <option key={b.id} value={b.id}>v{b.version}</option>)}
                </select></label>
            </div>
            <label className="field"><span className="label">Title</span><input name="title" required maxLength={120} className="input" placeholder="The Wreck Field opens up" /></label>
            <label className="field"><span className="label">Post</span><textarea name="body" required rows={6} maxLength={8000} className="input" placeholder={"New: Wreck Field zone past 300 m\nChanged: lantern drains 15% slower\nFixed: Pip clipping through wreck spars"} /></label>
            <p className="text-xs text-muted">Patch notes for a build also show once as “What&apos;s new” to players who played an earlier version.</p>
          </ActionForm>
        </details>
      ) : null}
    </section>
  );
}

// ---------- Works on ----------

export async function WorksOnCard({ build, viewerId }: { build: AddonBuild; viewerId: string }) {
  const levels = parseDevices(build.devices);
  const [votes, mine, played] = await Promise.all([
    db.deviceVote.groupBy({ by: ["device", "works"], where: { buildId: build.id }, _count: true }),
    db.deviceVote.findMany({ where: { buildId: build.id, userId: viewerId } }),
    db.playSession.aggregate({ where: { userId: viewerId, buildId: build.id }, _sum: { seconds: true } }),
  ]);
  const tally = new Map<string, { yes: number; no: number }>();
  for (const v of votes) { const t = tally.get(v.device) ?? { yes: 0, no: 0 }; t[v.works ? "yes" : "no"] += v._count; tally.set(v.device, t); }
  const rows = DEVICES.map((d) => ({ ...d, ...deviceSummary(levels[d.id], tally.get(d.id)), mine: mine.find((m) => m.device === d.id) }));
  const canVote = (played._sum.seconds ?? 0) >= 60;
  if (!rows.some((r) => r.level || r.votes) && !canVote) return null;
  return (
    <section className="card card-pad" aria-labelledby="works-on">
      <h2 id="works-on">Works on</h2>
      <p className="mt-1 text-xs text-muted">v{build.version}. Set by the team, confirmed by players. Resets each version.</p>
      <ul className="mt-3">
        {rows.map((r) => (
          <li key={r.id} className="row-line flex flex-wrap items-center gap-3 py-2.5 first:border-t-0">
            <Icon name={r.icon as IconName} size={20} className={r.level === "ready" ? "text-success" : r.level === "playable" ? "text-warning" : "text-muted"} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{r.label}</p>
              <p className="mono text-xs text-muted">{r.votes ?? (r.level ? "no player reports yet" : "not checked")}</p>
            </div>
            {r.level ? <span className={`pill ${levelTone[r.level]}`}>{DEVICE_LEVELS[r.level]}</span> : null}
            {canVote ? (
              <span className="flex gap-1" role="group" aria-label={`Does it work on ${r.label} for you?`}>
                <form action={voteDevice.bind(null, build.id, r.id, true)}><button className={`btn btn-sm px-2 ${r.mine?.works === true ? "border-success text-success" : ""}`} aria-pressed={r.mine?.works === true} title="Works for me" aria-label={`${r.label}: works for me`}><Icon name="check" size={13} /></button></form>
                <form action={voteDevice.bind(null, build.id, r.id, false)}><button className={`btn btn-sm px-2 ${r.mine?.works === false ? "border-danger text-danger" : ""}`} aria-pressed={r.mine?.works === false} title="Doesn't work for me" aria-label={`${r.label}: doesn't work for me`}><Icon name="x" size={13} /></button></form>
              </span>
            ) : null}
          </li>
        ))}
      </ul>
      {canVote ? <p className="mt-2 text-xs text-muted">You&apos;ve played this version, so you can say what worked for you.</p> : null}
    </section>
  );
}

/** Small pills for the hero: only devices the team marked Ready. */
export function DeviceBadges({ build }: { build: AddonBuild | null }) {
  if (!build) return null;
  const lv = parseDevices(build.devices);
  const ready = DEVICES.filter((d) => lv[d.id] === "ready" || lv[d.id] === "playable");
  if (!ready.length) return null;
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {ready.map((d) => <span key={d.id} className={`pill bg-[rgb(9_14_23/.7)] ${levelTone[lv[d.id]!]}`}><Icon name={d.icon as IconName} size={13} /> {d.label} {lv[d.id] === "ready" ? "ready" : "playable"}</span>)}
    </div>
  );
}

// ---------- Accessibility ----------

export function AccessibilityCard({ build }: { build: AddonBuild }) {
  const tags = parseAccess(build.access);
  if (!tags.length) return null;
  return (
    <section className="card card-pad" aria-labelledby="access-title">
      <h2 id="access-title" className="flex items-center gap-2"><Icon name="access" size={20} /> Accessibility</h2>
      <ul className="mt-3 space-y-2">
        {ACCESS_TAGS.filter((t) => tags.includes(t.id)).map((t) => (
          <li key={t.id} className="flex gap-2 text-sm"><Icon name="check" size={15} className="mt-0.5 shrink-0 text-success" /><span><strong className="font-semibold">{t.label}</strong><span className="block text-xs text-muted">{t.hint}</span></span></li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted">Declared by the team for v{build.version}. Something wrong? Use Report a problem.</p>
    </section>
  );
}
