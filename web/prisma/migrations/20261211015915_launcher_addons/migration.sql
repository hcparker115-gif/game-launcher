-- CreateTable
CREATE TABLE "GameNote" (
    "userId" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "body" TEXT NOT NULL DEFAULT '',
    "updatedAt" DATETIME NOT NULL,

    PRIMARY KEY ("userId", "gameId"),
    CONSTRAINT "GameNote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "GameNote_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Post" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "gameId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'DEVLOG',
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "buildId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Post_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Post_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Post_buildId_fkey" FOREIGN KEY ("buildId") REFERENCES "Build" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DeviceVote" (
    "buildId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "device" TEXT NOT NULL,
    "works" BOOLEAN NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY ("buildId", "userId", "device"),
    CONSTRAINT "DeviceVote_buildId_fkey" FOREIGN KEY ("buildId") REFERENCES "Build" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "DeviceVote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Artwork" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "kind" TEXT NOT NULL,
    "gameId" TEXT,
    "profileUserId" TEXT,
    "uploaderId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "widths" TEXT NOT NULL DEFAULT '[]',
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "sha256" TEXT NOT NULL,
    "reviewNote" TEXT NOT NULL DEFAULT '',
    "caption" TEXT NOT NULL DEFAULT '',
    "reviewedById" TEXT,
    "reviewedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Artwork_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Artwork_profileUserId_fkey" FOREIGN KEY ("profileUserId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Artwork_uploaderId_fkey" FOREIGN KEY ("uploaderId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Artwork" ("createdAt", "gameId", "height", "id", "kind", "profileUserId", "reviewNote", "reviewedAt", "reviewedById", "sha256", "status", "uploaderId", "width", "widths") SELECT "createdAt", "gameId", "height", "id", "kind", "profileUserId", "reviewNote", "reviewedAt", "reviewedById", "sha256", "status", "uploaderId", "width", "widths" FROM "Artwork";
DROP TABLE "Artwork";
ALTER TABLE "new_Artwork" RENAME TO "Artwork";
CREATE INDEX "Artwork_status_createdAt_idx" ON "Artwork"("status", "createdAt");
CREATE INDEX "Artwork_gameId_kind_status_idx" ON "Artwork"("gameId", "kind", "status");
CREATE INDEX "Artwork_profileUserId_kind_status_idx" ON "Artwork"("profileUserId", "kind", "status");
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
    "firstMove" TEXT NOT NULL DEFAULT '',
    "supports" TEXT NOT NULL DEFAULT '[]',
    "devices" TEXT NOT NULL DEFAULT '{}',
    "access" TEXT NOT NULL DEFAULT '[]',
    "uploaderId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Build_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Build_uploaderId_fkey" FOREIGN KEY ("uploaderId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Build" ("aiDisclosure", "approvedAt", "approvedById", "createdAt", "credits", "fileName", "gameId", "id", "lastVerifiedAt", "notes", "playtestMinutes", "playtestQuestion", "playtestUntil", "preflight", "releaseReason", "saveNote", "scanAttempts", "scanFinishedAt", "scanOverrideAt", "scanOverrideById", "scanStartedAt", "scanStatus", "sha256", "sizeBytes", "storagePath", "uploaderId", "version") SELECT "aiDisclosure", "approvedAt", "approvedById", "createdAt", "credits", "fileName", "gameId", "id", "lastVerifiedAt", "notes", "playtestMinutes", "playtestQuestion", "playtestUntil", "preflight", "releaseReason", "saveNote", "scanAttempts", "scanFinishedAt", "scanOverrideAt", "scanOverrideById", "scanStartedAt", "scanStatus", "sha256", "sizeBytes", "storagePath", "uploaderId", "version" FROM "Build";
DROP TABLE "Build";
ALTER TABLE "new_Build" RENAME TO "Build";
CREATE INDEX "Build_scanStatus_idx" ON "Build"("scanStatus");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "Post_gameId_createdAt_idx" ON "Post"("gameId", "createdAt");

-- Re-create the hand-written partial index (dropped by the Artwork table rebuild above).
CREATE UNIQUE INDEX "Artwork_one_approved_per_slot" ON "Artwork"(COALESCE("gameId", ''), COALESCE("profileUserId", ''), "kind") WHERE "status" = 'APPROVED';
CREATE UNIQUE INDEX "Artwork_one_pending_per_slot" ON "Artwork"(COALESCE("gameId", ''), COALESCE("profileUserId", ''), "kind") WHERE "status" = 'PENDING';
