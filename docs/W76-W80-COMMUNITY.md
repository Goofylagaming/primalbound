# W76–W80 — Community & Co-op (development candidate)

This batch implements all five community milestones with connected UI, authenticated server routes and persistent database records. It builds on the W71–W75 development candidates; it is not evidence of a production release. W70 remains the previously verified live base. No season is launched and no real player account or save is changed by development verification.

## Where players go

Open **Community** from the game navigation. Guests can browse public profiles, listed packs, the community feed and rankings, but cannot publish or participate. Sign in with the existing Primalbound account to change your profile, join a pack or play co-op. Community identity is separate from the existing solo Expedition Profile. No extra paid service, token, account provider or client dependency is introduced.

### W76 — Profiles II

**My Profile** starts Private. Choose Private, Unlisted (link-only) or Public (directory/feed), a display name, an optional plain-text biography and the exact fields to share: display name, victories/verified co-op honours, owned distinct-species count or saved build summaries. Review before saving. Summaries are refreshed explicitly from your latest stored cloud save, not a caller-supplied JSON document. Solo stats are labelled player-save data, not verified competitive achievements.

The share link contains a random opaque profile ID, not an account ID or login name. Guests do not automatically publish their device save. Equipment UIDs, account credentials, email, account identifiers and the complete save are never public projections. An unlisted profile is not in the public directory. Making a profile Private hides its associated feed posts and revokes its old share link; republishing generates a new link. The biography is shared when the profile is not private, so the review warns against contact details or personal information.

Profile changes have revisions. A changed review or switched account cannot overwrite another identity's settings. The previous local privacy prototype is retained as a pure helper but corrected to count owned unique species and actual saved-build records rather than the entire roster or nonexistent slots.

### W77 — Persistent player packs

**My Pack** supports creation, targeted seven-day invitations, acceptance/decline/revocation, and a private member roster. Each account can belong to one pack; packs hold up to 24 members. Tags are unique (2–6 alphanumeric characters). An owner can edit the name/description and opt into public directory/ranking visibility. Membership rosters are never public directory data.

The owner may promote/demote officers, remove members, transfer ownership and dissolve the pack. Officers may invite or remove ordinary members, launch/cancel expeditions and claim objectives. Officers cannot manage another officer or the owner. Ordinary members cannot administer the pack. An owner must transfer ownership or explicitly dissolve rather than accidentally abandon an ownerless pack.

Invitations target an existing public/unlisted profile ID and can be accepted only by the intended authenticated account. Expired, revoked, blocked or no-longer-authorized invitations fail. Membership capacity, one-pack ownership and role checks happen in the database transaction on each mutation. Removing/leaving cancels unfinished assignments and prevents reuse of the old frozen membership slot, while valid earned pack credit remains.

### W78 — Asynchronous cooperative expeditions

**Co-op Expeditions** offers Ironroot Relay, Delta Rescue and Rift Survey. An owner/officer launches at most one pack expedition per UTC day. At least two members are required. The roster and membership identities are frozen at launch; new joiners and departed/rejoined membership slots cannot participate in that old run.

Entry is open for 24 hours. Four successful field assignments from at least two different roster members complete the expedition. Each member can contribute twice, using at most six attempts. An assignment already begun can finish within its own 20-minute deadline after entry closes. A member has only one active field assignment at a time.

Co-op is a **separate standardized expedition mode**, not imported solo combat. Choose Balanced (120 Health), Guardian (140 Health), or Scout (120 Health and stronger correctly matched Scout orders). Fight three server-resolved encounters. Guard counters Charge, Scout counters Ambush, and Assault counters Exposed. Correct counters deal more damage and take less. Each turn uses server time, a current revision and an authenticated assignment owner; the server chooses stances and calculates damage. The client cannot submit victory, score, damage, currency or arbitrary character stats.

Completing a pack expedition records a permanent verified Pathfinder honour for valid contributors, once per route (three distinct titles). Repeat completions retain the title without duplicating it. No Bones, items, money or transferable value is awarded. No solo dinosaurs, stamina or equipment are consumed or altered. This allows real shared progress without pretending browser-editable solo saves are trustworthy competitive evidence. It is not real-time multiplayer, and it does not claim to prevent bots or multiple-account abuse.

### W79 — Shared objectives and rankings

Weeks begin Monday 00:00 UTC (times are shown in the player's local display format). Every successful field assignment gives 10 pack points; an expedition completion gives 30. Three objectives grant 30 additional points each when explicitly claimed by an owner/officer: one completed expedition, six assignments, and three contributing explorers. A claim is stored once; duplicate requests cannot pay it again. Weekly records and pack badges persist.

An assignment is credited to the expedition's launch week even if an eligible held assignment finishes after the weekly boundary. Leaving or being removed does not delete previously earned credit. Rankings include only listed packs and server-resolved community points, never submitted solo balances or victories. The bounded directory shows the top 30 among up to 500 current-week pack records; it is a small-community ranking, not an unlimited global competitive ladder. The UI shows the latest twelve pack weekly records and last sixty display badges; underlying weekly claim evidence is retained.

### W80 — Community hub, reporting and moderation

**Share a Showcase** publishes a selected companion, saved build, relic discovery or verified co-op achievement, plus plain-text title/caption. The card is rebuilt from the latest cloud record or server honours. Five posts per UTC day. A public profile is required. Publication is explicit and reviewed; private saves are never uploaded to the feed. Solo-save cards are labelled separately from server-verified achievements.

Authors can delete their posts. Signed-in players can block explorers and report posts/profiles for spam, harassment, inappropriate content, cheating or other concerns. Reports are private and do not automatically remove content, preventing a single report from becoming an arbitrary deletion control. Blocking removes the other explorer from the signed-in directory, feed and invitations; it is not a secrecy guarantee for already-public information when signed out.

Only configured moderator accounts see **Moderation**. They can hide, restore or dismiss reported content and view recent audit outcomes. Hidden profiles suppress their feed posts too. Users cannot undo moderation by saving new profile settings. Moderators cannot use this interface to access passwords or modify solo saves. This batch does not add direct messages, open chat, image uploads or a marketplace.

## Persistence, request safety and rollout

Community data uses two additive tables in the **existing account database**: a transaction gate and indexed JSON-text records. PostgreSQL and the existing strict SQLite adapter implement the same SQL contract. All authority comes from the existing authenticated session, not request fields. State-changing requests require JSON, the exact existing HTTPS-origin check, an intent header and an expected-account binding. Unknown actions/fields, oversized bodies and invalid references fail closed. Text is bounded, plain and rendered through React text nodes.

Each short community transaction takes the database gate, rechecks permissions and commits its records atomically. This deliberate small-community serialization favours correctness over maximum throughput; the separate account/save transactions do not take the community gate. An actor-bound request ID and canonical payload fingerprint preserve retry results for seven days. Reusing a key with different terms is rejected. Permanent membership uniqueness, battle revisions, contribution caps and claim records remain effective beyond the retry-receipt retention period. Server quotas and request throttles bound activity.

The same database backup includes the additive tables. Backup-health gating is preserved. Web gameplay save format stays **33**, its 250 KB cap is unchanged, and World saves remain separate. Community reads may inspect the signed-in user's already-saved cloud record for a whitelist projection; no community action writes the solo save or its revision.

The feature is **disabled unless `PRIMALBOUND_COMMUNITY_ENABLED=true`**. Enabling also requires at least one configured existing account ID in `PRIMALBOUND_COMMUNITY_MODERATORS`. This is an explicit release configuration, not a secret client role. No flag or production environment is changed by this candidate. Before rollout, back up the database, review moderator IDs, run the full same-commit Web/cloud/PostgreSQL/browser suites, deploy the compatible game/server together, verify profile privacy and permissions on isolated test accounts, publish the full player guide and confirm the usual single opt-in HerbyBot announcement. Do not silently enable the pending Season Zero calendar.

## Verification scope

Local tests exercise real SQLite persistence, rollback/concurrent revisions, permissions, actual server battles, one-time credit, profile revocation, reporting and HTTP-session/origin/expected-account protection. The native browser suite uses the actual built game UI over an isolated HTTPS fixture with real session records and transactional SQLite. Existing W61–W75 browser suites are retained. A separate explicit integration suite targets only a dedicated local CI PostgreSQL database and also starts the production server with the existing API mount.

System-managed local Chromium rejected the test HTTPS navigation; that is not a browser pass. Native Chromium/WebKit results must be taken from the isolated CI run. Record actual final counts and any failures in the PR; do not infer them from these source files or a previous milestone's green checks. This is not an independent security audit or load-test certification.
