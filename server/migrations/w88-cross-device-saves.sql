-- W88 cross-device saves. Idempotent upgrade for a database created before these columns existed.
-- Boot applies this file after schema.sql. Fresh installs already have the objects, so each statement is a no-op.
-- Safe to rerun. It adds columns and widens the history key. It does not rewrite save data.

ALTER TABLE pb_saves ADD COLUMN IF NOT EXISTS last_device_label text;

ALTER TABLE pb_save_history ADD COLUMN IF NOT EXISTS archive_kind text NOT NULL DEFAULT 'checkpoint';
ALTER TABLE pb_save_history ADD COLUMN IF NOT EXISTS device_id text NOT NULL DEFAULT '';
ALTER TABLE pb_save_history ADD COLUMN IF NOT EXISTS archive_id text NOT NULL DEFAULT '';

-- Existing rows arrive with a blank id. A later device copy at the same revision would
-- otherwise make the original copy impossible to select. Only blank ids are filled.
UPDATE pb_save_history
SET archive_id = md5(user_id::text || ':' || revision::text || ':' || archive_kind || ':' || device_id)
WHERE archive_id = '';

DO $$
BEGIN
 IF EXISTS (
  SELECT 1 FROM pg_constraint
  WHERE conrelid = 'pb_save_history'::regclass
   AND contype = 'p'
   AND pg_get_constraintdef(oid) NOT LIKE '%device_id%'
 ) THEN
  ALTER TABLE pb_save_history DROP CONSTRAINT pb_save_history_pkey;
  ALTER TABLE pb_save_history ADD PRIMARY KEY (user_id, revision, archive_kind, device_id);
 END IF;
END $$;

CREATE TABLE IF NOT EXISTS pb_save_devices (
 user_id uuid NOT NULL REFERENCES pb_users(id) ON DELETE CASCADE,
 device_id text NOT NULL,
 label text NOT NULL,
 last_revision integer NOT NULL DEFAULT 0,
 last_synced_at timestamptz NOT NULL DEFAULT now(),
 sync_state text NOT NULL DEFAULT 'synced',
 PRIMARY KEY (user_id, device_id)
);
CREATE INDEX IF NOT EXISTS pb_save_devices_recent
 ON pb_save_devices(user_id, last_synced_at DESC);
