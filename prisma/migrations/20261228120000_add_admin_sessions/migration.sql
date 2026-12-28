BEGIN;

CREATE TABLE "AdminSession" (
    "id" UUID NOT NULL,
    "userId" INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminSession_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "AdminSession_userId_fkey" FOREIGN KEY ("userId")
        REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "AdminSession_userId_idx" ON "AdminSession"("userId");
CREATE INDEX "AdminSession_createdAt_idx" ON "AdminSession"("createdAt");

-- Revoke sessions in the same transaction as any credential or privilege change.
CREATE FUNCTION "revoke_admin_sessions_after_user_change"() RETURNS trigger
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
BEGIN
    DELETE FROM "AdminSession" WHERE "userId" = NEW."id";
    RETURN NULL;
END;
$$;

CREATE TRIGGER "revoke_admin_sessions_after_user_change"
AFTER UPDATE OF "password", "role", "isActive" ON "User"
FOR EACH ROW
WHEN (OLD."password" IS DISTINCT FROM NEW."password"
    OR OLD."role" IS DISTINCT FROM NEW."role"
    OR OLD."isActive" IS DISTINCT FROM NEW."isActive")
EXECUTE FUNCTION "revoke_admin_sessions_after_user_change"();

COMMIT;
