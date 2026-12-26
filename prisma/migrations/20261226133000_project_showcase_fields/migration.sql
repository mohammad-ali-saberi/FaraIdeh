BEGIN;

-- Additive rollout: preserve all existing IDs, active flags, media and links.
ALTER TABLE "Project"
  ADD COLUMN "slug" TEXT,
  ADD COLUMN "githubLink" TEXT,
  ADD COLUMN "figmaLink" TEXT,
  ADD COLUMN "latinName" TEXT,
  ADD COLUMN "headline" TEXT,
  ADD COLUMN "status" TEXT,
  ADD COLUMN "facts" JSONB NOT NULL DEFAULT '[]',
  ADD COLUMN "overview" JSONB NOT NULL DEFAULT '[]',
  ADD COLUMN "outcome" TEXT,
  ADD COLUMN "contributors" JSONB NOT NULL DEFAULT '[]',
  ADD COLUMN "galleryMeta" JSONB NOT NULL DEFAULT '[]';

-- Preserve existing public URLs until the maintainer chooses custom slugs.
UPDATE "Project" SET "slug" = 'project-' || "id"::TEXT WHERE "slug" IS NULL;
CREATE UNIQUE INDEX "Project_slug_key" ON "Project"("slug");

CREATE TABLE "ProjectSlug" (
  "slug" TEXT NOT NULL,
  "projectId" INTEGER NOT NULL,
  CONSTRAINT "ProjectSlug_pkey" PRIMARY KEY ("slug"),
  CONSTRAINT "ProjectSlug_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "ProjectSlug_projectId_idx" ON "ProjectSlug"("projectId");
INSERT INTO "ProjectSlug" ("slug", "projectId")
  SELECT "slug", "id" FROM "Project" WHERE "slug" IS NOT NULL;

COMMIT;
