// Game-page pieces from the round-3 verdict: playtest asks, credits and AI
// disclosure, the member's own reports, the team's report inbox, build details.
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Icon } from "@/components/icons";
import { ReportForm } from "@/components/report-form";
import { timeAgo } from "@/components/ui";
import { confirmReport, saveBuildDetails } from "@/app/team-actions";
import { db } from "@/lib/db";
import { ACCESS_TAGS, DEVICES, DEVICE_LEVELS, parseAccess, parseDevices, parseFirstMove, parseSupports, SUPPORTS } from "@/lib/addons";

type B = {
  id: string; version: string; credits: string; aiDisclosure: string; saveNote: string;
  playtestQuestion: string; playtestMinutes: number | null; playtestUntil: Date | null; scanStatus: string;
};
type BA = B & { firstMove: string; supports: string; devices: string; access: string };

export const playtestOpen = (b: B) => !!b.playtestQuestion && b.scanStatus === "CLEAN" && (!b.playtestUntil || b.playtestUntil > new Date());

export function PlaytestCall({ slug, build }: { slug: string; build: B }) {
  return (
    <section className="card card-pad border-l-4 border-l-[var(--accent)]" aria-label="Playtest call">
      <p className="eyebrow">Playtest call · v{build.version}</p>
      <p className="mt-2 text-lg">{build.playtestQuestion}</p>
      <p className="mono mt-1 text-xs text-muted">
        {build.playtestMinutes ? `About ${build.playtestMinutes} min` : "Any length"}{build.playtestUntil ? ` · until ${build.playtestUntil.toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : ""} · test saves are kept apart from your real progress
      </p>
      <Link href={`/games/${slug}/play?build=${build.id}`} className="btn btn-sm btn-primary mt-4"><Icon name="play" size={14} /> Play the test build</Link>
    </section>
  );
}

export function CreditsSection({ build }: { build: B }) {
  if (!build.credits && !build.aiDisclosure) return null;
  return (
    <section className="card card-pad" aria-labelledby="credits-title">
      <h2 id="credits-title">Credits &amp; AI disclosure</h2>
      <p className="mt-1 text-xs text-muted">Declared by the team for v{build.version}.</p>
      {build.credits ? <div className="mt-3"><p className="eyebrow mb-1">Made by</p><p className="whitespace-pre-line text-sm">{build.credits}</p></div> : null}
      {build.aiDisclosure ? <div className="mt-3"><p className="eyebrow mb-1">How AI was used</p><p className="whitespace-pre-line text-sm">{build.aiDisclosure}</p></div> : null}
    </section>
  );
}

const STATUS: Record<string, string> = { OPEN: "Open", FIXED: "Fix shipped", CONFIRMED: "Fix confirmed", WONTFIX: "Won't fix" };

/** The member's own reports on this game, plus a form to file one. */
export async function MyReports({ gameId, userId, build }: { gameId: string; userId: string; build: { id: string; version: string } | null }) {
  const mine = await db.report.findMany({ where: { gameId, userId }, include: { fixedIn: { select: { version: true } } }, orderBy: { createdAt: "desc" }, take: 10 });
  if (!build && !mine.length) return null;
  return (
    <section className="card card-pad" aria-labelledby="myreports-title">
      <h2 id="myreports-title">Report a problem</h2>
      {mine.length ? (
        <ul className="mt-3">
          {mine.map((r) => (
            <li key={r.id} className="row-line py-3 text-sm">
              <p className="flex flex-wrap items-center gap-2">
                <span className={`pill ${r.status === "FIXED" ? "badge-info" : r.status === "CONFIRMED" ? "badge-clean" : r.status === "WONTFIX" ? "" : "badge-pending"}`}>{STATUS[r.status] ?? r.status}</span>
                <span className="mono text-xs text-muted">v{r.version} · {timeAgo(r.createdAt)}</span>
              </p>
              <p className="mt-1 line-clamp-2">{r.happened}</p>
              {r.fixNote ? <p className="mt-1 text-muted">Team: {r.fixNote}</p> : null}
              {r.status === "FIXED" ? (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="text-xs">Fixed in v{r.fixedIn?.version ?? "?"}. Does it work for you now?</span>
                  <form action={confirmReport.bind(null, r.id, true)}><button className="btn btn-sm btn-primary"><Icon name="check" size={13} /> Fixed</button></form>
                  <form action={confirmReport.bind(null, r.id, false)}><button className="btn btn-sm"><Icon name="x" size={13} /> Still broken</button></form>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {build ? (
        <details className="mt-3" open={!mine.length ? undefined : undefined}>
          <summary className="link cursor-pointer text-sm font-semibold">{mine.length ? "File another report" : "Something broke, or have an idea? Tell the team"}</summary>
          <div className="mt-3"><ReportForm buildId={build.id} version={build.version} /></div>
        </details>
      ) : null}
    </section>
  );
}

/** For the team: how many reports are waiting, with a link to the inbox. */
export async function TeamReportsCard({ gameId, slug }: { gameId: string; slug: string }) {
  const [open, fixed] = await Promise.all([
    db.report.count({ where: { gameId, status: "OPEN" } }),
    db.report.count({ where: { gameId, status: "FIXED" } }),
  ]);
  return (
    <section className="card card-pad" aria-label="Player reports">
      <div className="flex items-center justify-between gap-3">
        <h2>Player reports</h2>
        <Link href={`/games/${slug}/reports`} className="link text-sm font-semibold">Open inbox</Link>
      </div>
      <p className="mt-2 text-sm"><strong className="text-text">{open}</strong> <span className="text-muted">open</span> · <strong className="text-text">{fixed}</strong> <span className="text-muted">waiting for the reporter to confirm</span></p>
    </section>
  );
}

/** Team: credits, AI disclosure, save-compatibility note and the playtest ask for one build. */
export function BuildDetailsForm({ build, isRelease }: { build: BA; isRelease: boolean }) {
  const fm = parseFirstMove(build.firstMove);
  const sup = parseSupports(build.supports);
  const dev = parseDevices(build.devices);
  const acc = parseAccess(build.access);
  return (
    <details className="mt-3">
      <summary className="link cursor-pointer text-sm font-semibold">Build details{build.playtestQuestion ? " · playtest call set" : ""}</summary>
      <ActionForm action={saveBuildDetails} className="mt-3 grid gap-3 rounded-[6px] border border-line p-4 text-sm" submit="Save details" submitClass="btn btn-sm justify-self-start">
        <input type="hidden" name="buildId" value={build.id} />
        <label className="field"><span className="label">Credits (who made what)</span>
          <textarea name="credits" rows={2} maxLength={2000} className="input" defaultValue={build.credits} placeholder="Elf: design, code · Anisia: music · Fonts: Inter (OFL)" /></label>
        <label className="field"><span className="label">AI disclosure (which tools, for what)</span>
          <textarea name="aiDisclosure" rows={2} maxLength={2000} className="input" defaultValue={build.aiDisclosure} placeholder="Code with Claude · paintings with GPT image · sound effects hand-made" /></label>
        <label className="field"><span className="label">Save compatibility note</span>
          <input name="saveNote" maxLength={500} className="input" defaultValue={build.saveNote} placeholder="e.g. Saves from v1.0 carry over; v0.9 saves reset." /></label>
        <input type="hidden" name="addons" value="1" />
        <fieldset className="grid gap-3 rounded-[4px] border border-dashed border-line p-3">
          <legend className="label px-1">First Move (shown next to Play)</legend>
          <label className="field"><span className="label">Goal in one line</span>
            <input name="fmGoal" maxLength={160} className="input" defaultValue={fm?.goal ?? ""} placeholder="Get as deep as you can before your lantern runs out." /></label>
          {[1, 2, 3].map((n) => (
            <div key={n} className="grid gap-2 sm:grid-cols-[180px_1fr]">
              <input name={`fmKey${n}`} maxLength={40} className="input" aria-label={`Control ${n}: input`} defaultValue={fm?.controls[n - 1]?.[0] ?? ""} placeholder={["Tap / Space", "Hold", "Pearls"][n - 1]} />
              <input name={`fmAct${n}`} maxLength={80} className="input" aria-label={`Control ${n}: what it does`} defaultValue={fm?.controls[n - 1]?.[1] ?? ""} placeholder={["Turn Pip", "Dive faster (drains light)", "Refill your lantern 20%"][n - 1]} />
            </div>
          ))}
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="field"><span className="label">One round is a…</span><input name="fmUnit" maxLength={30} className="input" defaultValue={fm?.unit ?? ""} placeholder="dive, map, puzzle" /></label>
            <label className="field"><span className="label">Shortest round (min)</span><input name="fmMin" type="number" min={1} max={600} className="input" defaultValue={fm?.min ?? ""} /></label>
            <label className="field"><span className="label">Longest round (min)</span><input name="fmMax" type="number" min={1} max={600} className="input" defaultValue={fm?.max ?? ""} /></label>
          </div>
        </fieldset>
        <fieldset className="grid gap-2 rounded-[4px] border border-dashed border-line p-3">
          <legend className="label px-1">Launch options this build honours</legend>
          <p className="text-xs text-muted">The player sends them in the URL hash as <code>reef-prefs</code> (see games/README.md). Only tick what the build really reads.</p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">{SUPPORTS.map((o) => <label key={o.id} className="flex items-center gap-2"><input type="checkbox" name="supports" value={o.id} defaultChecked={sup.includes(o.id)} /> {o.label}</label>)}</div>
        </fieldset>
        <fieldset className="grid gap-2 rounded-[4px] border border-dashed border-line p-3">
          <legend className="label px-1">Works on (players can confirm)</legend>
          <div className="grid gap-2 sm:grid-cols-2">{DEVICES.map((d) => (
            <label key={d.id} className="field"><span className="label">{d.label}</span>
              <select name={`dev-${d.id}`} className="input" defaultValue={dev[d.id] ?? ""}>
                <option value="">Not checked</option>
                {Object.entries(DEVICE_LEVELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select></label>
          ))}</div>
        </fieldset>
        <fieldset className="grid gap-2 rounded-[4px] border border-dashed border-line p-3">
          <legend className="label px-1">Accessibility (shown on the game and in Discover filters)</legend>
          <div className="grid gap-2 sm:grid-cols-2">{ACCESS_TAGS.map((t) => <label key={t.id} className="flex items-start gap-2" title={t.hint}><input type="checkbox" name="access" value={t.id} defaultChecked={acc.includes(t.id)} className="mt-1" /> <span>{t.label}<span className="block text-xs text-muted">{t.hint}</span></span></label>)}</div>
          <p className="text-xs text-muted">Leave unticked what you haven&apos;t checked. Unknown is better than wrong.</p>
        </fieldset>
        {!isRelease ? (
          <fieldset className="grid gap-3 rounded-[4px] border border-dashed border-line p-3">
            <legend className="label px-1">Playtest call (shown to testers)</legend>
            <label className="field"><span className="label">What should testers look at?</span>
              <input name="playtestQuestion" maxLength={300} className="input" defaultValue={build.playtestQuestion} placeholder="Is wave 9 on Wreck Yard too hard now?" /></label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="field"><span className="label">Minutes needed</span>
                <input name="playtestMinutes" type="number" min={1} max={600} className="input" defaultValue={build.playtestMinutes ?? ""} /></label>
              <label className="field"><span className="label">Open until</span>
                <input name="playtestUntil" type="date" className="input" defaultValue={build.playtestUntil ? build.playtestUntil.toISOString().slice(0, 10) : ""} /></label>
            </div>
            <p className="text-xs text-muted">Leave the question empty to close the call.</p>
          </fieldset>
        ) : null}
      </ActionForm>
    </details>
  );
}
