-- Create a separate table; existing slider and project records are untouched.
CREATE TABLE "ProjectBanner" (
    "id" SERIAL NOT NULL,
    "photo" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectBanner_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ProjectBanner_isActive_sortOrder_idx" ON "ProjectBanner"("isActive", "sortOrder");
