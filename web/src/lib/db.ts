import { PrismaClient } from "@/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { artworkSrc } from "@/lib/artwork-spec";

function makeBase() {
  const url = process.env.DATABASE_URL ?? "file:./data/dev.db";
  return new PrismaClient({ adapter: new PrismaBetterSqlite3({ url }) });
}

/**
 * `user.image` is what every avatar on the site shows. A member's approved
 * profile picture replaces their Discord avatar here, in every query, so no
 * page has to know about it. Suspended members fall back to Discord (their
 * artwork stops being served). The raw column is untouched.
 */
function extend(base: PrismaClient) {
  return base.$extends({
    result: {
      user: {
        image: {
          needs: { image: true, avatarArtId: true, bannedAt: true },
          compute: (u) => (u.avatarArtId && !u.bannedAt ? artworkSrc(u.avatarArtId, 256) : u.image),
        },
      },
    },
  });
}

const globalForPrisma = globalThis as unknown as { prismaBase?: PrismaClient; prisma?: ReturnType<typeof extend> };

/** Plain client for Auth.js, which reads and writes the raw Discord avatar. */
export const baseDb = globalForPrisma.prismaBase ?? makeBase();
export const db = globalForPrisma.prisma ?? extend(baseDb);

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prismaBase = baseDb;
  globalForPrisma.prisma = db;
}
