-- W88 cross-device saves. Additive migration for a database that already has pb_saves.
-- Do not run this from the application, from CI, or against a production database.
-- Fresh installs already create these objects from schema.sql.
-- Apply this file yourself before a build that serves account saves.

ALTER TABLE pb_saves ADD COLUMN IF NOT EXISTS last_device_label text;

ALTER TABLE pb_save_history ADD COLUMN IF NOT EXISTS archive_kind text NOT NULL DEFAULT 'checkpoint';
ALTER TABLE pb_save_history ADD COLUMN IF NOT EXISTS device_id text NOT NULL DEFAULT '';
ALTER TABLE pb_save_history ADD COLUMN IF NOT EXISTS archive_id text NOT NULL DEFAULT '';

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
