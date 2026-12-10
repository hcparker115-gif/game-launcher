import { redirect } from "next/navigation";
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
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <div className="cover grain relative hidden lg:block" style={{ backgroundImage: "url(/art/art0.jpg)" }}>
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
        <p className="mono absolute bottom-8 left-8 text-xs text-[var(--on-art)]">Signal Drift · Salt Relay</p>
      </div>
      <main className="flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-md">
          <Brand size={32} />
          <h1 className="page-title mt-10">Members<br />only</h1>
          <p className="mt-4 text-lg text-muted">
            The Reef is where <strong className="text-text">The Pod</strong> shares, builds and plays its games. Sign in with the Discord account you use in the server.
          </p>

          {error ? (
            <p role="alert" className="mt-6 rounded-[var(--radius-control)] bg-danger-bg px-4 py-3 text-sm text-danger">
              {error === "Configuration"
                ? "Sign-in failed on our side (server configuration), not because of your account. The site owner can check the server log."
                : error === "AccessDenied"
                  ? "Discord sign-in was cancelled or denied. Try again and press Authorize."
                  : "Sign-in didn't complete. Please try again."}
            </p>
          ) : null}

          <form action={discordSignIn} className="mt-8">
            <button className="btn btn-primary btn-lg w-full">
              <DiscordGlyph /> Sign in with Discord
            </button>
          </form>
          <ul className="mt-6 space-y-2 text-sm text-muted">
            <li className="flex gap-2"><Icon name="check" size={16} className="mt-0.5 text-success" /> We only read your username, avatar and whether you&apos;re in The Pod.</li>
            <li className="flex gap-2"><Icon name="check" size={16} className="mt-0.5 text-success" /> Your Discord name shows on everything you post, for accountability.</li>
          </ul>

          {devUsers.length ? (
            <details className="card card-pad mt-10">
              <summary className="cursor-pointer text-sm font-semibold">Dev login (DEV_LOGIN=true)</summary>
              <form action={devSignIn} className="mt-4 flex gap-2">
                <select name="userId" className="input" aria-label="Seeded user">
                  {devUsers.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
                <button className="btn">Enter</button>
              </form>
            </details>
          ) : null}
        </div>
      </main>
    </div>
  );
}
