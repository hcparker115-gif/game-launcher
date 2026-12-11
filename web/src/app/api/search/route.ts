// Search Reef (Ctrl+K): games, projects and members this member can see, plus site actions.
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { myStuff, visibleGames } from "@/lib/queries";
import { getUser } from "@/lib/session";

const ACTIONS = [
  { label: "Publish a game", href: "/upload", hint: "Upload a build" },
  { label: "Redeem a key", href: "/redeem", hint: "Join a game or project" },
  { label: "Access keys", href: "/keys", hint: "Hand out access" },
  { label: "Projects", href: "/projects", hint: "Your teams" },
  { label: "Library", href: "/library", hint: "Your shelf" },
  { label: "Discover", href: "/store", hint: "Every game in The Pod" },
  { label: "Your profile", href: "/members/me", hint: "Stats and settings" },
];

export async function GET(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().toLowerCase().slice(0, 60);
  if (!q) return NextResponse.json({ games: [], projects: [], members: [], actions: ACTIONS.slice(0, 4) });

  const [visible, mine, members] = await Promise.all([
    visibleGames(user.id),
    myStuff(user.id),
    db.user.findMany({ where: { name: { contains: q }, bannedAt: null }, select: { id: true, name: true, image: true }, take: 5 }),
  ]);
  const seen = new Set<string>();
  const games = [...visible, ...mine.games.filter((g) => !g.takenDownAt)]
    .filter((g) => !seen.has(g.id) && seen.add(g.id) && (g.title.toLowerCase().includes(q) || g.tagline.toLowerCase().includes(q)))
    .slice(0, 6)
    .map((g) => ({ slug: g.slug, title: g.title, sub: `${g.owner.name ?? ""}${g.builds[0] ? ` · v${g.builds[0].version}` : ""}`, coverUrl: g.coverUrl, thumbArtId: g.thumbArtId }));
  const projects = mine.projects.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 4).map((p) => ({ slug: p.slug, name: p.name, sub: `${p._count.members + 1} members · ${p._count.games} games` }));
  const actions = ACTIONS.filter((a) => a.label.toLowerCase().includes(q) || a.hint.toLowerCase().includes(q)).map((a) => ({ ...a, href: a.href === "/members/me" ? `/members/${user.id}` : a.href }));
  return NextResponse.json({ games, projects, members, actions });
}
