-- One-time copy of the API's "Notification" table (ADR-0085, cutover). Reads the rows from stdin,
-- see "Move the old notifications" in the README. Safe to run again: known rows are only updated
-- with the time they were read.
\set ON_ERROR_STOP on
BEGIN;

CREATE TEMP TABLE old_notification (
  "id" uuid, "userId" uuid, "type" "NotificationType", "title" text, "body" text,
  "payload" jsonb, "readAt" timestamp(3), "createdAt" timestamp(3)
) ON COMMIT DROP;

\copy old_notification FROM pstdin

UPDATE "Notification" n
SET "readAt" = o."readAt",
    "dedupeKey" = CASE WHEN n."type" IN ('FOLLOW', 'FRIEND_ACCEPTED') THEN NULL ELSE n."dedupeKey" END
FROM old_notification o
WHERE n."id" = o."id" AND n."readAt" IS NULL AND o."readAt" IS NOT NULL;

-- The keys NotificationService gives new rows; a repeatable notification holds one only while unread.
WITH keyed AS (
  SELECT *, CASE
    WHEN "type" = 'FOLLOW' AND "readAt" IS NULL THEN 'follow-' || ("payload"->>'actorId')
    WHEN "type" = 'FRIEND_ACCEPTED' AND "readAt" IS NULL THEN 'friend-accepted-' || ("payload"->>'actorId')
    WHEN "type" = 'FRIEND_REQUEST' THEN 'friend-request-' || ("payload"->>'requestId')
    WHEN "type" = 'NEW_RELEASE' THEN coalesce(
      'release-published-' || ("payload"->>'albumId'), 'new-release-' || ("payload"->>'trackId'))
  END AS key
  FROM old_notification
), ranked AS (
  SELECT *, row_number() OVER (PARTITION BY "userId", key ORDER BY "createdAt", "id") AS n FROM keyed
)
INSERT INTO "Notification"
  ("id", "userId", "type", "title", "body", "payload", "readAt", "createdAt", "dedupeKey")
SELECT "id", "userId", "type", "title", "body", "payload", "readAt", "createdAt",
  -- old duplicates are kept, but only the first of them can hold the key
  CASE WHEN n = 1 THEN key END
FROM ranked
ON CONFLICT DO NOTHING;

SELECT (SELECT count(*) FROM old_notification) AS received,
  (SELECT count(*) FROM old_notification o JOIN "Notification" n USING ("id")) AS present;

COMMIT;
