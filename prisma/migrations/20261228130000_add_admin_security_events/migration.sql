BEGIN;

CREATE TYPE "AdminSecurityEventKind" AS ENUM (
    'LOGIN_SUCCEEDED', 'LOGIN_FAILED', 'ACCESS_THROTTLED', 'REAUTHENTICATION_FAILED',
    'PASSWORD_CHANGED', 'ROLE_CHANGED', 'ACCOUNT_ENABLED', 'ACCOUNT_DISABLED',
    'ADMIN_CREATED', 'ACCOUNT_DELETED', 'SESSION_REVOKED', 'MFA_ENROLLED', 'MFA_RESET', 'RECOVERY_CODE_USED'
);

-- Keep account identifiers after account deletion for incident investigation.
CREATE TABLE "AdminSecurityEvent" (
    "id" BIGSERIAL NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "kind" "AdminSecurityEventKind" NOT NULL,
    "actorId" INTEGER,
    "targetUserId" INTEGER,
    "reason" TEXT,
    "sourceKey" TEXT,
    "previousRole" TEXT,
    "newRole" TEXT,
    "revokedSessions" INTEGER,
    "deduplicationKey" TEXT,

    CONSTRAINT "AdminSecurityEvent_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AdminSecurityEvent_deduplicationKey_key" ON "AdminSecurityEvent"("deduplicationKey");
CREATE INDEX "AdminSecurityEvent_createdAt_idx" ON "AdminSecurityEvent"("createdAt");
CREATE INDEX "AdminSecurityEvent_targetUserId_createdAt_idx" ON "AdminSecurityEvent"("targetUserId", "createdAt");

CREATE OR REPLACE FUNCTION "revoke_admin_sessions_after_user_change"() RETURNS trigger
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
DECLARE
    actor_id INTEGER := NULLIF(current_setting('faraideh.admin_audit_actor', true), '')::INTEGER;
    revoked_count INTEGER;
BEGIN
    IF OLD."password" IS DISTINCT FROM NEW."password" THEN
        INSERT INTO "AdminSecurityEvent" ("kind", "actorId", "targetUserId")
        VALUES ('PASSWORD_CHANGED', actor_id, NEW."id");
    END IF;
    IF OLD."role" IS DISTINCT FROM NEW."role" THEN
        INSERT INTO "AdminSecurityEvent" ("kind", "actorId", "targetUserId", "previousRole", "newRole")
        VALUES ('ROLE_CHANGED', actor_id, NEW."id",
            CASE WHEN OLD."role" IN ('admin', 'writer', 'editor', 'user') THEN OLD."role" END,
            CASE WHEN NEW."role" IN ('admin', 'writer', 'editor', 'user') THEN NEW."role" END);
    END IF;
    IF OLD."isActive" IS DISTINCT FROM NEW."isActive" THEN
        INSERT INTO "AdminSecurityEvent" ("kind", "actorId", "targetUserId")
        VALUES ((CASE WHEN NEW."isActive" THEN 'ACCOUNT_ENABLED' ELSE 'ACCOUNT_DISABLED' END)::"AdminSecurityEventKind",
            actor_id, NEW."id");
    END IF;

    DELETE FROM "AdminSession" WHERE "userId" = NEW."id";
    GET DIAGNOSTICS revoked_count = ROW_COUNT;
    IF revoked_count > 0 THEN
        INSERT INTO "AdminSecurityEvent" ("kind", "actorId", "targetUserId", "reason", "revokedSessions")
        VALUES ('SESSION_REVOKED', actor_id, NEW."id", 'ACCOUNT_CHANGED', revoked_count);
    END IF;
    RETURN NULL;
END;
$$;

CREATE FUNCTION "audit_account_deletion"() RETURNS trigger
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
DECLARE
    actor_id INTEGER := NULLIF(current_setting('faraideh.admin_audit_actor', true), '')::INTEGER;
    revoked_count INTEGER;
BEGIN
    INSERT INTO "AdminSecurityEvent" ("kind", "actorId", "targetUserId")
    VALUES ('ACCOUNT_DELETED', actor_id, OLD."id");

    DELETE FROM "AdminSession" WHERE "userId" = OLD."id";
    GET DIAGNOSTICS revoked_count = ROW_COUNT;
    IF revoked_count > 0 THEN
        INSERT INTO "AdminSecurityEvent" ("kind", "actorId", "targetUserId", "reason", "revokedSessions")
        VALUES ('SESSION_REVOKED', actor_id, OLD."id", 'ACCOUNT_DELETED', revoked_count);
    END IF;
    RETURN OLD;
END;
$$;

CREATE TRIGGER "audit_account_deletion"
BEFORE DELETE ON "User"
FOR EACH ROW EXECUTE FUNCTION "audit_account_deletion"();

COMMIT;
