BEGIN;

ALTER TABLE "AdminSession" ADD COLUMN "mfaVerifiedAt" TIMESTAMPTZ(3);

CREATE TABLE "AdminMfa" (
    "userId" INTEGER NOT NULL,
    "encryptedSecret" TEXT NOT NULL,
    "lastTotpCounter" INTEGER,
    "recoveryCodeDigests" TEXT[] NOT NULL,

    CONSTRAINT "AdminMfa_pkey" PRIMARY KEY ("userId"),
    CONSTRAINT "AdminMfa_userId_fkey" FOREIGN KEY ("userId")
        REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

COMMIT;
