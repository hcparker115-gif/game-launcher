-- Suspensions bump this so old sign-in cookies stop working.
ALTER TABLE "User" ADD COLUMN "sessionVersion" INTEGER NOT NULL DEFAULT 0;
