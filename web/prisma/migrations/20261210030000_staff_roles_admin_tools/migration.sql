-- CreateTable
CREATE TABLE "SiteSetting" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "value" TEXT NOT NULL,
    "updatedAt" DATETIME NOT NULL,
    "updatedById" TEXT
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Game" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "tagline" TEXT NOT NULL DEFAULT '',
    "description" TEXT NOT NULL DEFAULT '',
    "coverUrl" TEXT,
    "coverVideoUrl" TEXT,
    "featuredAt" DATETIME,
    "takenDownAt" DATETIME,
    "takedownReason" TEXT NOT NULL DEFAULT '',
    "aiTools" TEXT NOT NULL DEFAULT '[]',
    "tags" TEXT NOT NULL DEFAULT '[]',
    "repoUrl" TEXT,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "visibility" TEXT NOT NULL DEFAULT 'POD',
    "releasedBuildId" TEXT,
    "pendingBuildId" TEXT,
    "reviewRequestedAt" DATETIME,
    "reviewNote" TEXT NOT NULL DEFAULT '',
    "ownerId" TEXT NOT NULL,
    "projectId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Game_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Game_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Game" ("aiTools", "coverUrl", "createdAt", "description", "id", "ownerId", "pendingBuildId", "projectId", "releasedBuildId", "repoUrl", "reviewNote", "reviewRequestedAt", "slug", "status", "tagline", "tags", "title", "updatedAt", "visibility") SELECT "aiTools", "coverUrl", "createdAt", "description", "id", "ownerId", "pendingBuildId", "projectId", "releasedBuildId", "repoUrl", "reviewNote", "reviewRequestedAt", "slug", "status", "tagline", "tags", "title", "updatedAt", "visibility" FROM "Game";
DROP TABLE "Game";
ALTER TABLE "new_Game" RENAME TO "Game";
CREATE UNIQUE INDEX "Game_slug_key" ON "Game"("slug");
CREATE TABLE "new_User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT,
    "email" TEXT,
    "emailVerified" DATETIME,
    "image" TEXT,
    "discordId" TEXT,
    "podVerifiedAt" DATETIME,
    "siteRole" TEXT,
    "bannedAt" DATETIME,
    "banReason" TEXT NOT NULL DEFAULT '',
    "bannedById" TEXT,
    "lastSeenAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
-- Carry the old admin flag over as OWNER (it was only ever set from ADMIN_DISCORD_IDS).
INSERT INTO "new_User" ("bannedAt", "createdAt", "discordId", "email", "emailVerified", "id", "image", "name", "podVerifiedAt", "siteRole") SELECT "bannedAt", "createdAt", "discordId", "email", "emailVerified", "id", "image", "name", "podVerifiedAt", CASE WHEN "isAdmin" THEN 'OWNER' ELSE NULL END FROM "User";
DROP TABLE "User";
ALTER TABLE "new_User" RENAME TO "User";
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "User_discordId_key" ON "User"("discordId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

