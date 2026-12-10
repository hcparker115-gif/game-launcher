import Link from "next/link";
import { notFound } from "next/navigation";
import { UploadFlow } from "@/components/upload-flow";
import { PageHeader } from "@/components/ui";
import { db } from "@/lib/db";
import { getRole } from "@/lib/access";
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
        maxMb={Number(process.env.MAX_UPLOAD_MB ?? "1024")}
      />
    </>
  );
}
