-- AlterTable
ALTER TABLE "Game" ADD COLUMN "releasedBuildId" TEXT;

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
    "uploaderId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Build_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Build_uploaderId_fkey" FOREIGN KEY ("uploaderId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Build" ("createdAt", "fileName", "gameId", "id", "notes", "scanFinishedAt", "scanStartedAt", "scanStatus", "sha256", "sizeBytes", "storagePath", "uploaderId", "version") SELECT "createdAt", "fileName", "gameId", "id", "notes", "scanFinishedAt", "scanStartedAt", "scanStatus", "sha256", "sizeBytes", "storagePath", "uploaderId", "version" FROM "Build";
DROP TABLE "Build";
ALTER TABLE "new_Build" RENAME TO "Build";
CREATE INDEX "Build_scanStatus_idx" ON "Build"("scanStatus");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
