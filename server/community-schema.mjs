/** Additive community-only tables. No game-save format or existing table changes. */
export function communitySchema(sqlite=false){
 const user=sqlite?'TEXT':'uuid';
 return `
CREATE TABLE IF NOT EXISTS pb_community_guard (id integer PRIMARY KEY CHECK(id=1));
INSERT INTO pb_community_guard(id) VALUES(1) ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS pb_community_profiles (
 user_id ${user} PRIMARY KEY REFERENCES pb_users(id) ON DELETE CASCADE,
 code varchar(24) NOT NULL UNIQUE, display_name varchar(32) NOT NULL, bio varchar(240) NOT NULL,
 visibility integer NOT NULL DEFAULT 0 CHECK(visibility IN (0,1)),
 allow_invites integer NOT NULL DEFAULT 0 CHECK(allow_invites IN (0,1)),
 blocked integer NOT NULL DEFAULT 0 CHECK(blocked IN (0,1)), revision integer NOT NULL DEFAULT 1,
 showcase TEXT NOT NULL DEFAULT '[]', achievements TEXT NOT NULL DEFAULT '[]',
 created_at bigint NOT NULL, updated_at bigint NOT NULL
);
CREATE TABLE IF NOT EXISTS pb_community_packs (
 id varchar(24) PRIMARY KEY, name varchar(32) NOT NULL, description varchar(240) NOT NULL,
 revision integer NOT NULL DEFAULT 1, blocked integer NOT NULL DEFAULT 0 CHECK(blocked IN (0,1)), created_at bigint NOT NULL
);
CREATE TABLE IF NOT EXISTS pb_community_members (
 user_id ${user} PRIMARY KEY REFERENCES pb_users(id) ON DELETE CASCADE,
 pack_id varchar(24) NOT NULL REFERENCES pb_community_packs(id) ON DELETE CASCADE,
 role varchar(8) NOT NULL CHECK(role IN ('owner','officer','member')), joined_at bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS pb_community_member_pack ON pb_community_members(pack_id);
CREATE UNIQUE INDEX IF NOT EXISTS pb_community_one_owner ON pb_community_members(pack_id) WHERE role='owner';
CREATE TABLE IF NOT EXISTS pb_community_invites (
 id varchar(24) PRIMARY KEY, pack_id varchar(24) NOT NULL REFERENCES pb_community_packs(id) ON DELETE CASCADE,
 target_id ${user} NOT NULL REFERENCES pb_users(id) ON DELETE CASCADE,
 invited_by ${user} NOT NULL REFERENCES pb_users(id) ON DELETE CASCADE, expires_at bigint NOT NULL,
 UNIQUE(pack_id,target_id)
);
CREATE INDEX IF NOT EXISTS pb_community_invite_target ON pb_community_invites(target_id);
CREATE TABLE IF NOT EXISTS pb_community_reports (
 id varchar(24) PRIMARY KEY, reporter_id ${user} NOT NULL REFERENCES pb_users(id) ON DELETE CASCADE,
 target_type varchar(7) NOT NULL CHECK(target_type IN ('profile','pack')), target_code varchar(24) NOT NULL,
 reason varchar(24) NOT NULL, details varchar(500) NOT NULL, snapshot_name varchar(32) NOT NULL, snapshot_text varchar(240) NOT NULL,
 status varchar(6) NOT NULL DEFAULT 'open' CHECK(status IN ('open','closed')), created_at bigint NOT NULL,
 UNIQUE(reporter_id,target_type,target_code)
);
CREATE TABLE IF NOT EXISTS pb_community_audit (
 id varchar(24) PRIMARY KEY, scope varchar(24) NOT NULL, actor_id ${user} REFERENCES pb_users(id) ON DELETE SET NULL,
 action varchar(32) NOT NULL, created_at bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS pb_community_audit_scope ON pb_community_audit(scope,created_at);
`;
}
