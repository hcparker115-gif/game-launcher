-- AlterTable
ALTER TABLE "Game" ADD COLUMN "bannerArtId" TEXT;
ALTER TABLE "Game" ADD COLUMN "sideArtId" TEXT;
ALTER TABLE "Game" ADD COLUMN "thumbArtId" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN "bannerArtId" TEXT;
ALTER TABLE "User" ADD COLUMN "sideArtId" TEXT;

-- CreateTable
CREATE TABLE "Artwork" (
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
    "reviewedById" TEXT,
    "reviewedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Artwork_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Artwork_profileUserId_fkey" FOREIGN KEY ("profileUserId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Artwork_uploaderId_fkey" FOREIGN KEY ("uploaderId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "Artwork_status_createdAt_idx" ON "Artwork"("status", "createdAt");

-- CreateIndex
CREATE INDEX "Artwork_gameId_kind_status_idx" ON "Artwork"("gameId", "kind", "status");

-- CreateIndex
CREATE INDEX "Artwork_profileUserId_kind_status_idx" ON "Artwork"("profileUserId", "kind", "status");

