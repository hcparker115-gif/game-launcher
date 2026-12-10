-- At most one waiting and one live artwork per slot (game or profile + kind).
-- Expression/partial indexes are not expressible in schema.prisma; keep this
-- migration when generating future diffs (do not let them drop these).
CREATE UNIQUE INDEX "Artwork_one_pending_per_slot" ON "Artwork"(COALESCE("gameId", ''), COALESCE("profileUserId", ''), "kind") WHERE "status" = 'PENDING';
CREATE UNIQUE INDEX "Artwork_one_approved_per_slot" ON "Artwork"(COALESCE("gameId", ''), COALESCE("profileUserId", ''), "kind") WHERE "status" = 'APPROVED';