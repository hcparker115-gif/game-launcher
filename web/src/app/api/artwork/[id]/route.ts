// Serve a stored artwork variant. Each request applies the same visibility as
// the page the art belongs to:
//   game art    -> whoever can open the game page (staff always);
//   profile art -> any member, unless the profile owner is suspended (staff/self only).
// Waiting (PENDING) art only goes to the people who can edit that slot, and staff.
// Responses must revalidate every time (ETag makes that cheap), so a takedown,
// suspension or lost key applies on the next request.
import { readFile } from "node:fs/promises";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getUser } from "@/lib/session";
import { canViewGame } from "@/lib/access";
import { artFile, canEditArt, targetOf } from "@/lib/artwork";

const notFound = () => new NextResponse(null, { status: 404, headers: { "Cache-Control": "no-store" } });

export async function GET(req: NextRequest, ctx: RouteContext<"/api/artwork/[id]">) {
  const user = await getUser();
  if (!user) return new NextResponse(null, { status: 401, headers: { "Cache-Control": "no-store" } });
  const { id } = await ctx.params;
  if (!/^[a-z0-9]{10,40}$/i.test(id)) return notFound();
  const art = await db.artwork.findUnique({ where: { id } });
  if (!art || !["APPROVED", "PENDING"].includes(art.status)) return notFound();

  if (!user.isStaff) {
    if (art.status === "PENDING") {
      if (!(await canEditArt(user, targetOf(art)))) return notFound();
    } else if (art.gameId) {
      const game = await db.game.findUnique({ where: { id: art.gameId }, select: { id: true, visibility: true, status: true, ownerId: true } });
      if (!game || !(await canViewGame(user.id, game))) return notFound();
    } else {
      const owner = await db.user.findUnique({ where: { id: art.profileUserId! }, select: { id: true, bannedAt: true } });
      if (!owner || (owner.bannedAt && owner.id !== user.id)) return notFound();
    }
  }

  let widths: number[] = [];
  try { widths = (JSON.parse(art.widths) as number[]).sort((a, b) => a - b); } catch {}
  if (!widths.length) return notFound();
  const want = Number(req.nextUrl.searchParams.get("w") ?? widths[widths.length - 1]);
  // Largest stored size that fits the request, or the smallest we have.
  const w = [...widths].reverse().find((x) => x <= want) ?? widths[0];

  // Content for an id+width never changes, so the ETag only needs those.
  const etag = `"${art.id}-${w}"`;
  const headers = {
    "Content-Type": "image/webp",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
    "Cache-Control": "private, no-cache",
    ETag: etag,
  };
  if (req.headers.get("if-none-match") === etag) return new NextResponse(null, { status: 304, headers });

  let data: Buffer;
  try {
    data = await readFile(artFile(art.id, w));
  } catch {
    return notFound();
  }
  return new NextResponse(new Uint8Array(data), { headers: { ...headers, "Content-Length": String(data.length) } });
}
