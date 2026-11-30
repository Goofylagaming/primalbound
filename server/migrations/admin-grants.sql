-- Admin gifts and compensation. Safe on an empty database.
-- The server also runs this statement on boot (CREATE TABLE IF NOT EXISTS).
-- It does not alter player saves, seasons, or discovery records.
CREATE TABLE IF NOT EXISTS pb_grant_definitions (
 id TEXT PRIMARY KEY,
 kind TEXT NOT NULL,
 target_user_id TEXT,
 cutoff TEXT,
 payload TEXT NOT NULL,
 reason TEXT NOT NULL,
 actor_id TEXT NOT NULL,
 request_id TEXT NOT NULL UNIQUE,
 created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS pb_grant_receipts (
 id TEXT PRIMARY KEY,
 grant_id TEXT NOT NULL,
 user_id TEXT NOT NULL,
 status TEXT NOT NULL,
 claim_request_id TEXT,
 claimed_revision INTEGER,
 created_at TEXT NOT NULL,
 claimed_at TEXT,
 UNIQUE (grant_id, user_id)
);
CREATE INDEX IF NOT EXISTS pb_grant_receipts_user ON pb_grant_receipts(user_id, status);
CREATE TABLE IF NOT EXISTS pb_grant_claims (
 request_id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL,
 grant_ids TEXT NOT NULL,
 revision INTEGER NOT NULL,
 created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS pb_grant_previews (
 id TEXT PRIMARY KEY,
 actor_id TEXT NOT NULL,
 payload TEXT NOT NULL,
 created_at TEXT NOT NULL,
 consumed_at TEXT
);
CREATE TABLE IF NOT EXISTS pb_grant_audit (
 id TEXT PRIMARY KEY,
 at TEXT NOT NULL,
 actor_id TEXT,
 action TEXT NOT NULL,
 request_id TEXT,
 data TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS pb_grant_audit_time ON pb_grant_audit(at, id);
CREATE INDEX IF NOT EXISTS pb_grant_definitions_time ON pb_grant_definitions(created_at, id);
-- A configured username is sealed the first time the server sees it.
-- A missing name stays unbound across restarts. It does not follow a later signup.
CREATE TABLE IF NOT EXISTS pb_grant_admin_usernames (
 username_lower TEXT PRIMARY KEY,
 user_id TEXT,
 sealed_at TEXT NOT NULL
);
