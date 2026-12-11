
-- CreateTable
CREATE TABLE "Report" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "gameId" TEXT NOT NULL,
    "buildId" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'BUG',
    "expected" TEXT NOT NULL DEFAULT '',
    "happened" TEXT NOT NULL,
    "context" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "fixedInBuildId" TEXT,
    "fixNote" TEXT NOT NULL DEFAULT '',
    "taskId" TEXT,
    "closedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Report_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Report_buildId_fkey" FOREIGN KEY ("buildId") REFERENCES "Build" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Report_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Report_fixedInBuildId_fkey" FOREIGN KEY ("fixedInBuildId") REFERENCES "Build" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Build" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "gameId" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "notes" TEXT NOT NULL DEFAULT '',
    "fileName" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "sha256" TEXT NOT NULL,
    "storagePath" TEXT NOT NULL,
    "scanStatus" TEXT NOT NULL DEFAULT 'QUEUED',
    "scanStartedAt" DATETIME,
    "scanFinishedAt" DATETIME,
    "lastVerifiedAt" DATETIME,
    "scanAttempts" INTEGER NOT NULL DEFAULT 0,
    "approvedAt" DATETIME,
    "approvedById" TEXT,
    "scanOverrideAt" DATETIME,
    "scanOverrideById" TEXT,
    "credits" TEXT NOT NULL DEFAULT '',
    "aiDisclosure" TEXT NOT NULL DEFAULT '',
    "playtestQuestion" TEXT NOT NULL DEFAULT '',
    "playtestMinutes" INTEGER,
    "playtestUntil" DATETIME,
    "preflight" TEXT NOT NULL DEFAULT '',
    "releaseReason" TEXT NOT NULL DEFAULT '',
    "saveNote" TEXT NOT NULL DEFAULT '',
    "uploaderId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Build_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Build_uploaderId_fkey" FOREIGN KEY ("uploaderId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Build" ("approvedAt", "approvedById", "createdAt", "fileName", "gameId", "id", "lastVerifiedAt", "notes", "scanAttempts", "scanFinishedAt", "scanOverrideAt", "scanOverrideById", "scanStartedAt", "scanStatus", "sha256", "sizeBytes", "storagePath", "uploaderId", "version") SELECT "approvedAt", "approvedById", "createdAt", "fileName", "gameId", "id", "lastVerifiedAt", "notes", "scanAttempts", "scanFinishedAt", "scanOverrideAt", "scanOverrideById", "scanStartedAt", "scanStatus", "sha256", "sizeBytes", "storagePath", "uploaderId", "version" FROM "Build";
DROP TABLE "Build";
ALTER TABLE "new_Build" RENAME TO "Build";
CREATE INDEX "Build_scanStatus_idx" ON "Build"("scanStatus");
CREATE TABLE "new_CloudSave" (
    "userId" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "channel" TEXT NOT NULL DEFAULT 'release',
    "data" TEXT NOT NULL DEFAULT '{}',
    "bytes" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" DATETIME NOT NULL,

    PRIMARY KEY ("userId", "gameId", "channel"),
    CONSTRAINT "CloudSave_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CloudSave_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_CloudSave" ("bytes", "data", "gameId", "updatedAt", "userId") SELECT "bytes", "data", "gameId", "updatedAt", "userId" FROM "CloudSave";
DROP TABLE "CloudSave";
ALTER TABLE "new_CloudSave" RENAME TO "CloudSave";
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
    "sessionVersion" INTEGER NOT NULL DEFAULT 0,
    "showPlayActivity" BOOLEAN NOT NULL DEFAULT true,
    "bannerArtId" TEXT,
    "sideArtId" TEXT,
    "avatarArtId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_User" ("avatarArtId", "banReason", "bannedAt", "bannedById", "bannerArtId", "createdAt", "discordId", "email", "emailVerified", "id", "image", "lastSeenAt", "name", "podVerifiedAt", "sessionVersion", "sideArtId", "siteRole") SELECT "avatarArtId", "banReason", "bannedAt", "bannedById", "bannerArtId", "createdAt", "discordId", "email", "emailVerified", "id", "image", "lastSeenAt", "name", "podVerifiedAt", "sessionVersion", "sideArtId", "siteRole" FROM "User";
DROP TABLE "User";
ALTER TABLE "new_User" RENAME TO "User";
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "User_discordId_key" ON "User"("discordId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "Report_gameId_status_createdAt_idx" ON "Report"("gameId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "Report_userId_status_idx" ON "Report"("userId", "status");

