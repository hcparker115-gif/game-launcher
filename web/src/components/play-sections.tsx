// Game-page sections for the Steam-inspired features: reviews, achievements, leaderboards.
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Icon } from "@/components/icons";
import { Avatar, timeAgo } from "@/components/ui";
import { deleteReview, removeScore, replyToReview, saveReview, setReviewHidden, toggleHelpful } from "@/app/play-actions";
import { db } from "@/lib/db";
import { achievementsFor, fmtPlaytime, reviewEligibility, reviewScores, type ReviewScore } from "@/lib/play-data";

const TONE: Record<ReviewScore["tone"], string> = { good: "text-success", mixed: "text-warning", bad: "text-danger", none: "text-muted" };

export function ScoreLine({ score, prefix }: { score: ReviewScore; prefix?: string }) {
  return (
    <span className="text-sm">
      {prefix ? <span className="text-muted">{prefix} </span> : null}
      <strong className={TONE[score.tone]}>{score.label}</strong>
      {score.count ? <span className="mono text-xs text-muted"> · {score.pct}% of {score.count}</span> : null}
    </span>
  );
}

type Viewer = { id: string; isStaff: boolean };

export async function ReviewsSection({ game, viewer, currentVersion, isGameAdmin, sort }: {
  game: { id: string; slug: string; title: string; ownerId: string; status: string };
  viewer: Viewer;
  currentVersion: string | null;
  isGameAdmin: boolean;
  sort: "helpful" | "recent";
}) {
  const [scores, reviews, elig] = await Promise.all([
    reviewScores(game.id, currentVersion),
    db.review.findMany({
      where: { gameId: game.id, ...(viewer.isStaff ? {} : { OR: [{ hiddenAt: null }, { userId: viewer.id }] }) },
      include: { user: { select: { id: true, name: true, image: true } }, votes: { where: { userId: viewer.id }, select: { userId: true } } },
      orderBy: sort === "recent" ? [{ createdAt: "desc" }] : [{ helpful: "desc" }, { createdAt: "desc" }],
      take: 30,
    }),
    reviewEligibility(viewer.id, game),
  ]);
  const mine = reviews.find((r) => r.userId === viewer.id) ?? null;

  return (
    <section className="card card-pad" id="reviews" aria-labelledby="reviews-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="reviews-title">Pod reviews</h2>
          <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1">
            <ScoreLine score={scores.all} prefix="All versions:" />
            {currentVersion ? <ScoreLine score={scores.current} prefix={`v${currentVersion}:`} /> : null}
          </div>
        </div>
        <nav className="flex gap-1 text-sm" aria-label="Sort reviews">
          {(["helpful", "recent"] as const).map((s) => (
            <Link key={s} href={`?reviews=${s}#reviews`} scroll={false} className={`btn btn-sm ${sort === s ? "btn-primary" : ""}`} aria-current={sort === s ? "true" : undefined}>
              {s === "helpful" ? "Most helpful" : "Newest"}
            </Link>
          ))}
        </nav>
      </div>

      {game.status === "PUBLISHED" ? (
        elig.ok ? (
          <ActionForm action={saveReview} className="mt-5 grid gap-3 rounded-[6px] border border-line p-4" submit={mine ? "Update review" : "Post review"} submitClass="btn btn-sm btn-primary justify-self-start">
            <input type="hidden" name="gameId" value={game.id} />
            <fieldset className="flex flex-wrap gap-2">
              <legend className="label mb-2">{mine ? "Your review" : `Would you recommend ${game.title}?`}</legend>
              <label className="btn btn-sm has-[:checked]:border-[var(--success)] has-[:checked]:text-success">
                <input type="radio" name="recommended" value="yes" defaultChecked={mine ? mine.recommended : true} className="sr-only" /> <Icon name="check" size={14} /> Recommend
              </label>
              <label className="btn btn-sm has-[:checked]:border-[var(--danger)] has-[:checked]:text-danger">
                <input type="radio" name="recommended" value="no" defaultChecked={mine ? !mine.recommended : false} className="sr-only" /> <Icon name="x" size={14} /> Not for me
              </label>
            </fieldset>
            <textarea name="body" required minLength={20} maxLength={4000} rows={4} className="input" defaultValue={mine?.body ?? ""} placeholder="What worked, what didn't, what would make it better? The team reads these." aria-label="Review text" />
            <p className="text-xs text-muted">Your playtime ({fmtPlaytime(elig.secs)}) and the version you played are shown with your review.</p>
          </ActionForm>
        ) : (
          <p className="mt-5 rounded-[6px] border border-dashed border-line p-4 text-sm text-muted">{elig.why}</p>
        )
      ) : null}

      <ul className="mt-4">
        {reviews.map((r) => {
          const voted = r.votes.length > 0;
          return (
            <li key={r.id} className={`row-line py-5 ${r.hiddenAt ? "opacity-60" : ""}`}>
              <div className="flex flex-wrap items-center gap-3">
                <Avatar name={r.user.name} image={r.user.image} size={34} />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2">
                    <Link href={`/members/${r.user.id}`} className="font-semibold hover:text-accent">{r.user.name}</Link>
                    <span className={`pill ${r.recommended ? "badge-clean" : "badge-quarantined"}`}>
                      <Icon name={r.recommended ? "check" : "x"} size={12} /> {r.recommended ? "Recommended" : "Not recommended"}
                    </span>
                    {r.hiddenAt ? <span className="pill badge-pending">Hidden by staff</span> : null}
                  </p>
                  <p className="mono mt-0.5 text-xs text-muted">
                    {fmtPlaytime(r.playSeconds)} played{r.version ? ` · reviewed v${r.version}` : ""}{currentVersion && r.version && r.version !== currentVersion ? " (game updated since)" : ""} · {timeAgo(r.updatedAt)}
                  </p>
                </div>
              </div>
              <p className="mt-3 whitespace-pre-line">{r.body}</p>

              {r.devReply ? (
                <div className="mt-3 border-l-2 border-l-[var(--accent)] pl-4">
                  <p className="eyebrow">Developer response{r.devReplyAt ? ` · ${timeAgo(r.devReplyAt)}` : ""}</p>
                  <p className="mt-1 whitespace-pre-line text-sm">{r.devReply}</p>
                </div>
              ) : null}

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {r.userId !== viewer.id ? (
                  <form action={toggleHelpful.bind(null, r.id)}>
                    <button className={`btn btn-sm ${voted ? "btn-primary" : ""}`} aria-pressed={voted}><Icon name="check" size={13} /> Helpful{r.helpful ? ` · ${r.helpful}` : ""}</button>
                  </form>
                ) : (
                  <>
                    <span className="mono text-xs text-muted">{r.helpful} found this helpful</span>
                    {!r.hiddenAt ? <form action={deleteReview.bind(null, r.id)}><button className="btn btn-sm btn-danger">Delete my review</button></form> : null}
                  </>
                )}
                {viewer.isStaff ? (
                  <form action={setReviewHidden.bind(null, r.id, !r.hiddenAt)}><button className="btn btn-sm"><Icon name="eyeOff" size={13} /> {r.hiddenAt ? "Restore" : "Hide"}</button></form>
                ) : null}
              </div>

              {isGameAdmin ? (
                <details className="mt-3">
                  <summary className="link cursor-pointer text-sm font-semibold">{r.devReply ? "Edit developer response" : "Write a developer response"}</summary>
                  <ActionForm action={replyToReview} className="mt-2 grid gap-2" submit="Save response" submitClass="btn btn-sm justify-self-start">
                    <input type="hidden" name="reviewId" value={r.id} />
                    <textarea name="reply" rows={3} maxLength={2000} className="input" defaultValue={r.devReply} aria-label="Developer response" placeholder="Thank them, clarify, or say what you're changing. Leave empty to remove." />
                  </ActionForm>
                </details>
              ) : null}
            </li>
          );
        })}
        {!reviews.length ? <li className="py-4 text-muted">No reviews yet. Play it and be the first.</li> : null}
      </ul>
    </section>
  );
}

export async function AchievementsSection({ gameId, viewerId }: { gameId: string; viewerId: string }) {
  const list = await achievementsFor(gameId, viewerId);
  if (!list.length) return null;
  const got = list.filter((a) => a.unlockedAt).length;
  return (
    <section className="card card-pad" aria-labelledby="ach-title">
      <div className="flex items-center justify-between gap-3">
        <h2 id="ach-title">Achievements</h2>
        <span className="mono text-xs text-muted">{got} / {list.length}</span>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
        <div className="h-full bg-[var(--ember)]" style={{ width: `${(got / list.length) * 100}%` }} />
      </div>
      <ul className="mt-4 space-y-3">
        {list.map((a) => {
          const secret = a.hidden && !a.unlockedAt;
          return (
            <li key={a.id} className={`flex items-start gap-3 ${a.unlockedAt ? "" : "opacity-60"}`}>
              <span className={`mt-0.5 grid size-9 shrink-0 place-items-center rounded-[4px] border ${a.unlockedAt ? "border-[var(--ember)] text-[var(--ember)]" : "border-line text-muted"}`}>
                <Icon name={a.unlockedAt ? "star" : "lock"} size={16} />
              </span>
              <div className="min-w-0">
                <p className="font-semibold">{secret ? "Hidden achievement" : a.name}</p>
                <p className="text-sm text-muted">{secret ? "Keep playing to find this one." : a.description}</p>
                <p className="mono mt-0.5 text-xs text-muted">{a.rarity}% of players{a.unlockedAt ? ` · unlocked ${timeAgo(a.unlockedAt)}` : ""}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const MODE_NAMES: Record<string, string> = { dive: "Deepest dive", daily: "Daily", endless: "Endless", "kelp-gate": "Kelp Gate", "wreck-yard": "Wreck Yard", "drowned-citadel": "Drowned Citadel" };
export function modeName(m: string) {
  const day = /^daily-(\d{4})(\d{2})(\d{2})$/.exec(m);
  if (day) return `Daily · ${new Date(Date.UTC(+day[1], +day[2] - 1, +day[3])).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}`;
  return MODE_NAMES[m] ?? m.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export async function LeaderboardSection({ gameId, viewerId, canModerate }: { gameId: string; viewerId: string; canModerate: boolean }) {
  const scores = await db.score.findMany({ where: { gameId }, include: { user: { select: { id: true, name: true, image: true } } }, orderBy: [{ value: "desc" }, { updatedAt: "asc" }] });
  if (!scores.length) return null;
  // Daily boards are per day; show only the newest one.
  const all = [...new Set(scores.map((s) => s.mode))];
  const latestDaily = all.filter((m) => /^daily-\d{8}$/.test(m)).sort().pop();
  const modes = all.filter((m) => !/^daily(-\d{8})?$/.test(m) || m === latestDaily);
  return (
    <section className="card card-pad" aria-labelledby="lb-title">
      <h2 id="lb-title">Leaderboards</h2>
      <p className="mt-1 text-xs text-muted">Scores are reported by the game from the current release. Staff and the game&apos;s admins can remove bad entries.</p>
      <div className="mt-3 space-y-5">
        {modes.map((m) => {
          const rows = scores.filter((s) => s.mode === m);
          const top = rows.slice(0, 10);
          const meIdx = rows.findIndex((s) => s.userId === viewerId);
          return (
            <div key={m}>
              <p className="eyebrow mb-2">{modeName(m)}</p>
              <ol className="space-y-1">
                {top.map((s, i) => (
                  <li key={s.id} className={`flex items-center gap-2 rounded-[4px] px-2 py-1 text-sm ${s.userId === viewerId ? "bg-surface-2" : ""}`}>
                    <span className={`mono w-6 text-right text-xs ${i < 3 ? "text-[var(--ember)]" : "text-muted"}`}>{i + 1}</span>
                    <Avatar name={s.user.name} image={s.user.image} size={22} />
                    <Link href={`/members/${s.user.id}`} className="min-w-0 flex-1 truncate hover:text-accent">{s.user.name}</Link>
                    <span className="mono text-xs" title={`v${s.version}`}>{s.label || s.value}</span>
                    {canModerate ? <form action={removeScore.bind(null, s.id)}><button className="text-muted hover:text-danger" aria-label={`Remove ${s.user.name}'s score`}><Icon name="x" size={12} /></button></form> : null}
                  </li>
                ))}
              </ol>
              {meIdx >= 10 ? <p className="mono mt-1 px-2 text-xs text-muted">You: #{meIdx + 1} · {rows[meIdx].label || rows[meIdx].value}</p> : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
