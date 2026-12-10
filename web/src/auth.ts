import NextAuth, { type NextAuthConfig } from "next-auth";
import Discord from "next-auth/providers/discord";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { db } from "@/lib/db";
import { checkPodMembership, devLoginEnabled } from "@/lib/pod";

const adminIds = new Set(
  (process.env.ADMIN_DISCORD_IDS ?? "").split(",").map((s) => s.trim()).filter(Boolean),
);

const providers: NextAuthConfig["providers"] = [
  Discord({
    // Discord now returns iss=https://discord.com on the callback (RFC 9207). Without
    // this, Auth.js compares it to its placeholder issuer and rejects every login.
    issuer: "https://discord.com",
    // guilds.members.read lets us confirm membership in The Pod without a bot.
    authorization: { params: { scope: "identify email guilds.members.read", prompt: "none" } },
  }),
];

if (devLoginEnabled()) {
  providers.push(
    Credentials({
      id: "dev",
      name: "Dev login",
      credentials: { userId: { label: "Seeded user id" } },
      async authorize(creds) {
        const id = typeof creds?.userId === "string" ? creds.userId : "";
        // Fixture accounts only: never let dev login impersonate a real Discord-linked user.
        if (!id.startsWith("dev-")) return null;
        const user = await db.user.findUnique({ where: { id }, include: { accounts: { select: { id: true } } } });
        if (!user || user.bannedAt || user.discordId || user.accounts.length) return null;
        return { id: user.id, name: user.name, email: user.email, image: user.image };
      },
    }),
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- generated client path differs from @prisma/client
  adapter: PrismaAdapter(db as any),
  // JWT sessions so the dev Credentials provider works; every request still reloads
  // the user from the DB in requireUser(), so bans and Pod removals apply immediately.
  session: { strategy: "jwt", maxAge: 7 * 24 * 3600 },
  providers,
  pages: { signIn: "/signin", error: "/signin" },
  callbacks: {
    async signIn({ account }) {
      if (account?.provider === "dev") return devLoginEnabled();
      if (account?.provider !== "discord" || !account.access_token) return false;
      const check = await checkPodMembership(account.access_token);
      if (check.ok) return true;
      return `/denied?reason=${check.reason}`;
    },
    async jwt({ token, user }) {
      if (user?.id) token.sub = user.id;
      return token;
    },
    async session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
  events: {
    async signIn({ user, account }) {
      if (account?.provider !== "discord" || !user.id) return;
      // Auth.js only stores tokens on first link; keep them fresh for re-checks.
      await db.account.updateMany({
        where: { provider: "discord", providerAccountId: account.providerAccountId },
        data: {
          access_token: account.access_token,
          refresh_token: account.refresh_token,
          expires_at: account.expires_at,
          scope: account.scope,
        },
      });
      await db.user.update({
        where: { id: user.id },
        data: {
          discordId: account.providerAccountId,
          podVerifiedAt: new Date(),
          // Synced both ways: removing an ID from ADMIN_DISCORD_IDS revokes admin on next sign-in.
          isAdmin: adminIds.has(account.providerAccountId),
        },
      });
    },
  },
});
