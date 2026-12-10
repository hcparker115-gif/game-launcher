-- AlterTable
ALTER TABLE "Build" ADD COLUMN "approvedAt" DATETIME;
ALTER TABLE "Build" ADD COLUMN "approvedById" TEXT;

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
INSERT INTO "new_Game" ("aiTools", "coverUrl", "createdAt", "description", "id", "ownerId", "projectId", "releasedBuildId", "repoUrl", "slug", "status", "tagline", "tags", "title", "updatedAt", "visibility") SELECT "aiTools", "coverUrl", "createdAt", "description", "id", "ownerId", "projectId", "releasedBuildId", "repoUrl", "slug", "status", "tagline", "tags", "title", "updatedAt", "visibility" FROM "Game";
DROP TABLE "Game";
ALTER TABLE "new_Game" RENAME TO "Game";
CREATE UNIQUE INDEX "Game_slug_key" ON "Game"("slug");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
