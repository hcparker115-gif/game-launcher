import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getRole } from "@/lib/access";
import { getUser } from "@/lib/session";

// Live scan progress for the publish screen.
export async function GET(_req: Request, ctx: RouteContext<"/api/builds/[buildId]/status">) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const { buildId } = await ctx.params;
  const build = await db.build.findUnique({
    where: { id: buildId },
    include: { steps: { orderBy: { order: "asc" } }, findings: true },
  });
  if (!build) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!(await getRole(user.id, { gameId: build.gameId }))) return NextResponse.json({ error: "No access" }, { status: 403 });

  return NextResponse.json(
    {
      scanStatus: build.scanStatus,
      sha256: build.sha256,
      steps: build.steps.map((s) => ({ name: s.name, status: s.status, detail: s.detail })),
      findings: build.findings.map((f) => ({ severity: f.severity, rule: f.rule, path: f.path, detail: f.detail, engine: f.engine })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
