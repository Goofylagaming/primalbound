# W76–W77 — private-by-default profiles and persistent player packs

Development candidate stacked on W73–W75 `f49f204be7a4c2c76c7e29d06ed64917985c1ad9`. Not a production rollout. W78 cooperative expeditions, W79 objectives/rankings and the W80 community feed are not implemented by this batch.

## Player guide

Open **Expedition Journal → Community**. On phones choose Community in the Journal section selector. An enabled cloud host and an authenticated account are required; guest campaigns continue unchanged when community is unavailable. The screen does not upload or replace a campaign.

### W76: profiles and showcases

Choose a community alias separate from your sign-in name and an optional plain-text bio. Profiles start **private**. Choose up to three companion species and three earned Journey milestones from your currently stored cloud save. The server copies only canonical catalogue names for those selected records, not your full roster, individual names, balances, inventory or login information. These showcases are explicitly player-reported game progress, not verified competitive rankings.

Review the exact privacy setting, then confirm. Checking **Share this profile with anyone who has its link** enables its link-only public page. There is no searchable player directory. **Hide shared profile** immediately removes public access after confirmation; it does not leave your pack. Public pages and API responses are non-cacheable and marked no-index, but shared information can still be copied by visitors. A stale pending publication cannot undo a later hide.

Targeted pack invitations are a separate opt-in. You may keep your profile private, enable invitations and give a friend your 24-character code. Turning invitations off deletes pending invitations. Your chosen name and role are visible to fellow pack members once you join; the roster is not public.

### W77: player packs

A player pack is a persistent account organisation, **not** the existing three-dinosaur battle party. One account can belong to one pack, with up to **24 members**. Creating a pack is free. Its creator becomes owner. All members have to accept a targeted invitation; no browser save or guessed account identifier can enrol somebody.

Owners and officers can invite by code and revoke pending invitations. A pack and a recipient may each have at most ten pending invitations, which expire after seven days. Only the invited account can accept. The server rechecks capacity, membership, invitation validity and the issuer's current authority. Simultaneous last-place claims cannot exceed capacity or put one account in two packs.

The owner may edit pack details, promote/demote officers, remove another member, transfer ownership to an existing unrestricted member, or disband. Officers cannot remove members, promote themselves or take ownership. Demotion, removal or departure revokes invitations issued by the affected member. Transferring ownership makes the previous owner an officer. Owners must transfer ownership or explicitly disband before leaving, so a pack is never left without an owner by an application action.

Every change has a review/confirmation step. Disbanding additionally requires typing the current pack name and removes all memberships/invitations, not game saves. Old revisions and account-switch races are rejected with a request to refresh rather than applying to a different account or a changed group.

### Reports and moderation

Use **Find profile** with an explicitly shared code to view/report public content. Members may report their current pack. Reports retain the name and bio/description as they appeared when reported. Repeated reports by the same account/target update one record; a closed report can be reopened for newly reported content.

A server-configured moderator can read reports, restrict or restore a profile/pack and close a report. Game achievements and pack ownership never grant moderation privileges. Restoring a profile leaves it private with invitations off. Restricted members can still leave, and a restricted pack owner can disband. No email, Discord message, live chat or automatic penalty to a game save is added.

## Persistence and deployment boundary

The feature is off by default. Enabling requires **both** `PRIMALBOUND_COMMUNITY_ENABLED=true` and at least one explicit existing account UUID in `PRIMALBOUND_COMMUNITY_MODERATOR_IDS`. No environment variable was changed by this development work. Without a moderator, community remains disabled rather than disabling the existing game/account service. A malformed configured moderator list is rejected at startup.

Enabling creates only the new `pb_community_*` tables, indexes and a guard row in the existing Primalbound account database. No existing table, game-save format, wallet or source record is rewritten. PostgreSQL and the existing queued SQLite pool are supported. The SQLite off-site backup already snapshots the whole database; the new tables remain inside that existing backup boundary. Cloud backup health gates community access too. Explicitly verify backup/recovery and the target account IDs before a later rollout.

Public routes are `/community/profiles/<code>` and `/api/community/profiles/<code>`, under the current game mount (normally `/web`). Private APIs use the existing session cookie. Mutations require a same-origin HTTPS Origin, JSON, an 8 KB body cap, the currently authenticated account binding and applicable record revision. Roles and actor identity are never taken from game-save data. No new runtime package is added.

Mutations use bound SQL in transactions. A PostgreSQL transaction-level initialization lock protects concurrent schema setup; a dedicated community guard row serializes changes across workers. SQLite uses the existing pool queue and `BEGIN IMMEDIATE`. This conservative first implementation prioritizes correctness for small packs; it is not a high-throughput multiplayer architecture. Request limits are process-local defence in depth; database constraints/capacity/ownership rules remain authoritative. Public read limits use the socket peer instead of trusting arbitrary forwarded headers, so a shared reverse proxy can share a limit. Production edge limits should be reviewed before a broad public rollout.

Game-save format stays **33**, with Web and World saves separate. Community membership does not roll back when a player imports an older game save. Public showcase snapshots update only when the profile owner deliberately saves selected records again. There are no pack currency rewards, paid random rewards, shared inventories, trading, co-op contribution credits or competitive rankings in this batch.

## Verification

See the actual candidate workflow logs for final counts. Local SQL/auth/privacy/concurrency and client tests, native desktop/WebKit tests, real isolated PostgreSQL tests and all retained W61–W75 regressions are required before a release. Native UI tests use disposable HTTPS accounts with real session-cookie authentication and the production community route handler; all external requests are blocked. PostgreSQL tests refuse any database other than the explicitly named loopback/CI disposable test database.

The existing production branch and live account database are not used for these tests. Do not label the feature live or the W78–W80 block complete because this candidate passes.
