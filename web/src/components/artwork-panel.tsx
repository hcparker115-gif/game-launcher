import { ArtworkUploader, type SlotState } from "@/components/artwork-uploader";
import { db } from "@/lib/db";
import { KINDS_FOR, type ArtKind } from "@/lib/artwork-spec";
import type { ArtTarget } from "@/lib/artwork";
import { setStillCaption } from "@/app/addon-actions";

/** Current, waiting and last-rejected artwork for each slot of a game or profile. */
async function slots(target: ArtTarget): Promise<SlotState[]> {
  const where = target.type === "game" ? { gameId: target.gameId } : { profileUserId: target.userId };
  const rows = await db.artwork.findMany({
    where: { ...where, status: { in: ["APPROVED", "PENDING", "REJECTED"] } },
    orderBy: { createdAt: "desc" },
    select: { id: true, kind: true, status: true, reviewNote: true, createdAt: true, reviewedAt: true, caption: true },
  });
  return (KINDS_FOR[target.type] as readonly ArtKind[]).map((kind) => {
    const mine = rows.filter((r) => r.kind === kind);
    const current = mine.find((r) => r.status === "APPROVED");
    const pending = mine.find((r) => r.status === "PENDING");
    const rejected = mine.find((r) => r.status === "REJECTED");
    // Only show a rejection that's newer than what's live now.
    const freshReject = rejected && (!current || rejected.createdAt > current.createdAt) ? rejected : null;
    return {
      kind,
      current: current ? { id: current.id, caption: current.caption } : null,
      pending: pending ? { id: pending.id, at: pending.createdAt.toISOString() } : null,
      rejected: freshReject ? { note: freshReject.reviewNote, at: (freshReject.reviewedAt ?? freshReject.createdAt).toISOString() } : null,
    };
  });
}

export async function ArtworkPanel({ target, autoApprove, title = "Artwork", intro }: {
  target: ArtTarget; autoApprove: boolean; title?: string; intro?: string;
}) {
  const list = await slots(target);
  const targetParam = target.type === "game" ? `game:${target.gameId}` : "me";
  return (
    <section className="card card-pad" aria-labelledby="artwork-title">
      <h2 id="artwork-title">{title}</h2>
      <p className="mt-1 text-sm text-muted">
        {intro ?? "Upload your own art."}{" "}
        {autoApprove ? "You're Reef staff, so your uploads go live right away." : "A mod or admin checks each image before anyone else sees it. Until then the Reef art stays up."}
      </p>
      <div className="mt-5 space-y-6">
        {list.map((s) => (
          <div key={s.kind} className="border-t border-line pt-5 first:border-t-0 first:pt-0">
            <ArtworkUploader slot={s} target={targetParam} autoApprove={autoApprove} />
            {s.kind.startsWith("STILL") && s.current ? (
              <form action={setStillCaption.bind(null, s.current.id)} className="mt-3 flex flex-wrap items-end gap-2">
                <label className="field min-w-0 flex-1 text-sm"><span className="label">Caption</span>
                  <input name="caption" maxLength={140} defaultValue={s.current.caption} className="input" placeholder="e.g. The tide shifts this row next turn" /></label>
                <button className="btn btn-sm">Save caption</button>
              </form>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
}
