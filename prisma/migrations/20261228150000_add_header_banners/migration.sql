CREATE TABLE "HeaderBanner" (
    "id" INTEGER NOT NULL,
    "photo" TEXT,
    "linkUrl" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HeaderBanner_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "HeaderBanner_slot_check" CHECK ("id" IN (1, 2))
);
