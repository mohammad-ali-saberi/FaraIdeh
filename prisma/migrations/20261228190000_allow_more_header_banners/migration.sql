BEGIN;

ALTER TABLE "HeaderBanner" DROP CONSTRAINT "HeaderBanner_slot_check";

CREATE SEQUENCE "HeaderBanner_id_seq" OWNED BY "HeaderBanner"."id";
SELECT setval(
    '"HeaderBanner_id_seq"',
    COALESCE(MAX("id"), 1),
    COUNT(*) > 0
)
FROM "HeaderBanner";

ALTER TABLE "HeaderBanner"
    ALTER COLUMN "id" SET DEFAULT nextval('"HeaderBanner_id_seq"');

COMMIT;
