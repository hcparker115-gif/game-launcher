import Link from "next/link";
import { notFound } from "next/navigation";
import { ArtworkPanel } from "@/components/artwork-panel";
import { UploadFlow } from "@/components/upload-flow";
import { PageHeader } from "@/components/ui";
import { db } from "@/lib/db";
import { getRole } from "@/lib/access";
import { canEditArt } from "@/lib/artwork";
import { roleAtLeast } from "@/lib/domain";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Upload build" };

export default async function UploadBuildPage({ params }: PageProps<"/upload/[slug]">) {
  const user = await requireUser();
  const { slug } = await params;
  const game = await db.game.findUnique({ where: { slug }, include: { builds: { orderBy: { createdAt: "desc" }, take: 1 }, project: true } });
  if (!game) notFound();
  const role = await getRole(user.id, { gameId: game.id });
  if (!roleAtLeast(role?.role, "CONTRIBUTOR")) notFound();
  const canEditArtwork = await canEditArt(user, { type: "game", gameId: game.id });

  return (
    <>
      <PageHeader
        eyebrow="Creator workshop"
        title="Publish a build"
        sub={<>{game.title} · <Link href={`/games/${game.slug}`} className="link">view game page</Link></>}
      />
      <UploadFlow
        game={{ id: game.id, slug: game.slug, title: game.title, team: game.project?.name ?? user.name ?? "", status: game.status }}
        lastVersion={game.builds[0]?.version ?? null}
        canPublish={roleAtLeast(role?.role, "ADMIN")}
        directRelease={user.isStaff}
        maxMb={Number(process.env.MAX_UPLOAD_MB ?? "1024")}
      />
      {canEditArtwork ? (
        <div className="mt-8">
          <ArtworkPanel
            target={{ type: "game", gameId: game.id }}
            autoApprove={user.isStaff}
            title="Thumbnail and artwork (optional)"
            intro="Give your game its own card thumbnail, page banner and side banner. You can change these any time from the game page."
          />
        </div>
      ) : null}
    </>
  );
}
