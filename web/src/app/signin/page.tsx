import { redirect } from "next/navigation";
import { ArtImage, ArtVideo, Sparks } from "@/components/art";
import { DiscordGlyph, Icon } from "@/components/icons";
import { Brand } from "@/components/ui";
import { devSignIn, discordSignIn } from "@/app/actions";
import { db } from "@/lib/db";
import { devLoginEnabled } from "@/lib/pod";
import { getUser } from "@/lib/session";

export const metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function SignInPage({ searchParams }: PageProps<"/signin">) {
  if (await getUser()) redirect("/store");
  const { error } = await searchParams;
  const devUsers = devLoginEnabled() ? await db.user.findMany({ where: { id: { startsWith: "dev-" } }, orderBy: { name: "asc" } }) : [];

  return (
    <div className="relative isolate min-h-dvh overflow-hidden bg-[#080f1a]">
      {/* Full-bleed gate. The panel sits on the quiet right side of the art. */}
      <div className="absolute inset-0 -z-10" aria-hidden="true">
        <ArtImage id="hero-last-lantern" priority position="38% 40%" />
        <ArtVideo id="hero-last-lantern" position="38% 40%" />
        <Sparks />
        <div className="absolute inset-0 bg-[linear-gradient(270deg,rgb(9_14_23/.95)_0%,rgb(9_14_23/.78)_34%,rgb(9_14_23/.1)_70%)] max-lg:bg-[linear-gradient(0deg,rgb(9_14_23/.96)_0%,rgb(9_14_23/.8)_55%,rgb(9_14_23/.25)_100%)]" />
      </div>

      <div className="mx-auto flex min-h-dvh max-w-[1400px] items-end justify-end px-5 py-10 lg:items-center lg:px-14">
        <main className="arrival card bracket w-full max-w-[440px] bg-[rgb(16_25_37/.9)] p-7 backdrop-blur-sm sm:p-9">
          <Brand size={20} />
          <p className="kicker mt-9">Members only</p>
          <h1 className="page-title silver mt-3">Return to the Reef</h1>
          <p className="mt-4 text-muted">
            The Reef is where <strong className="text-text">The Pod</strong> shares, builds and plays its games. Sign in with the Discord account you use in the server.
          </p>

          {error ? (
            <p role="alert" className="mt-6 rounded-[var(--radius-control)] border border-[color-mix(in_srgb,var(--danger)_40%,transparent)] bg-danger-bg px-4 py-3 text-sm text-danger">
              {error === "Configuration"
                ? "Sign-in failed on our side (server configuration), not because of your account. The site owner can check the server log."
                : error === "AccessDenied"
                  ? "Discord sign-in was cancelled or denied. Try again and press Authorize."
                  : "Sign-in didn't complete. Please try again."}
            </p>
          ) : null}

          <form action={discordSignIn} className="mt-7">
            <button className="btn btn-primary btn-lg w-full">
              <DiscordGlyph /> Sign in with Discord
            </button>
          </form>
          <ul className="mt-6 space-y-2.5 text-sm text-muted">
            <li className="flex gap-2.5"><Icon name="check" size={16} className="mt-0.5 shrink-0 text-success" /> We only read your username, avatar and whether you&apos;re in The Pod.</li>
            <li className="flex gap-2.5"><Icon name="check" size={16} className="mt-0.5 shrink-0 text-success" /> Your Discord name shows on everything you post, for accountability.</li>
            <li className="flex gap-2.5"><Icon name="shield" size={16} className="mt-0.5 shrink-0 text-accent" /> Every game is malware-scanned and approved by staff before release.</li>
          </ul>

          {devUsers.length ? (
            <details className="mt-8 rounded-[var(--radius-control)] border border-line p-4">
              <summary className="cursor-pointer text-sm font-semibold">Dev login (DEV_LOGIN=true)</summary>
              <form action={devSignIn} className="mt-4 flex gap-2">
                <select name="userId" className="input" aria-label="Seeded user">
                  {devUsers.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
                <button className="btn">Enter</button>
              </form>
            </details>
          ) : null}
        </main>
      </div>
    </div>
  );
}
