import Link from "next/link";
import { Icon } from "@/components/icons";
import { Brand } from "@/components/ui";

export const metadata = { title: "Not in The Pod" };

const REASONS: Record<string, { title: string; body: string }> = {
  not_member: {
    title: "You're not in The Pod yet",
    body: "The Reef is only open to members of The Pod Discord server. Ask a member for an invite, join the server (and finish its rules screen), then sign in again.",
  },
  missing_role: {
    title: "Almost there",
    body: "You're in The Pod, but The Reef needs a member role you don't have yet. Ask a moderator to grant it, then sign in again.",
  },
  misconfigured: {
    title: "Sign-in isn't set up",
    body: "The site owner still needs to set POD_GUILD_ID. Nobody can sign in until then.",
  },
  banned: {
    title: "Your access is suspended",
    body: "Reef staff suspended this account. If you think that's a mistake, message a moderator in The Pod.",
  },
  no_discord_app: {
    title: "Discord sign-in isn't set up",
    body: "The site owner still needs to set AUTH_DISCORD_ID and AUTH_DISCORD_SECRET (from the Discord Developer Portal) and POD_GUILD_ID, then restart the server.",
  },
};

export default async function DeniedPage({ searchParams }: PageProps<"/denied">) {
  const { reason } = await searchParams;
  const r = REASONS[String(reason)] ?? {
    title: "We couldn't confirm your membership",
    body: "Discord didn't confirm that you're in The Pod. Try signing in again in a minute.",
  };
  return (
    <main className="flex min-h-dvh items-center justify-center px-6">
      <div className="w-full max-w-lg">
        <Brand />
        <div className="card card-pad mt-10">
          <span className="pill badge-quarantined"><Icon name="lock" size={13} /> Access denied</span>
          <h1 className="display mt-4 text-4xl">{r.title}</h1>
          <p className="mt-4 text-muted">{r.body}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/signin" className="btn btn-primary">Try another Discord account</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
