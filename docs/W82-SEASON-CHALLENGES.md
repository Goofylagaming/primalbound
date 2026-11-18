# W82 candidate — Season Challenges and Saved Rewards

Release status: W82 shipped on 18 November 2026 at Web/account-server commit `22fca6ae6ae9a8a9755440d2c7949ad4ae209e1c`, following the verified candidate built from `066d29b7427ef500f297e60b2f69c9b04f90ad55`. This document records the player-guide chapter and verification contract. Shipping the framework and challenges does not schedule or launch a season.

## Player guide

Open **Expedition Operations → Discoveries & Relics → Season Zero**. When Season Zero is scheduled and open, review and confirm its free enrollment. The new **Season challenges** section then shows daily and weekly discovery goals, rewards and exact dispatch windows in AEST.

| Challenge | Requirement | Reward | New period begins |
|---|---|---|---|
| Daily discoveries | Fully extract three eligible world discoveries | 300 Bones and 3 Herbs | Every day at 00:00 AEST |
| Weekly discoveries | Fully extract twelve eligible world discoveries | 1,200 Bones, 3 Prime Essence and 2 Shards | Monday at 00:00 AEST |

One eligible discovery advances both its daily and weekly goal. Clear all three encounters and extract the cargo. Partial extraction, ordinary operations, pre-enrollment dispatches and discoveries dispatched after the season closes do not earn challenge progress.

The expedition's dispatch time determines its day and week. A run dispatched on Sunday at 23:59 AEST still counts toward Sunday's daily goal and the ending weekly goal if extracted on Monday. An eligible run may also finish after the season closes. The existing server calendar determines dispatch eligibility; a device clock cannot select a new challenge period.

Completed rewards are kept in **Earned rewards from previous periods** or **Saved rewards ready to claim** after a reset or season close. Review each reward, then confirm it once. Claimed records stay in challenge history. No login streak is required. Unfinished past periods only accept eligible expeditions already dispatched during those periods.

The existing 18-point Season Zero milestones remain separate. Eligible discoveries can keep advancing daily and weekly challenges after those milestone points reach their cap.

If the server calendar is unavailable or stale, refresh it to view the current period. Saved earned rewards remain reviewable offline. A successfully checked unscheduled season is displayed separately from a failed calendar request. A changed server season configuration preserves saved rewards and asks the player to refresh instead of offering impossible repeat enrollment.

## Save compatibility and recovery

Save format **34** adds a separate, versioned `operations.seasonChallenges` record. The existing `operations.exploration` and its Season Zero ledger retain their established shape. Older supported saves migrate without backfilling rewards from lifetime discovery totals or season points. An eligible held format-33 expedition can earn its first challenge evidence when fully extracted after upgrading.

Restore and import reject malformed challenge records and new records incorrectly labelled as old or versionless saves. Compact and plain saves preserve evidence and claim history. Existing format-upgrade archival keeps the old cloud save before replacing it. Normal cloud synchronization rejects erased receipts, erased claims, reassignment of a receipt to a different AEST bucket, future evidence, and format downgrades. Explicit archived recovery remains available and retains the displaced save in history.

This uses the game's existing local-save progression model. The receipt and cloud-transition checks protect consistency and duplicate claims; they are not a new server-authoritative anti-cheat system.

## Implementation contract

- Evidence is credited only at the canonical validated, full-extraction seam. Frozen dispatch time and season enrollment are retained; neither claim confirmation nor late extraction invents current-period evidence.
- One 28-day pilot can touch at most 113 six-hour discovery slots, 29 AEST days and five AEST weeks. Sorted slot rows store two disjoint region masks because AEST midnight falls within a six-hour discovery window. A region/window can earn evidence once.
- Claims store sorted daily or weekly period keys and require their full earned threshold. Confirmation re-reviews the saved record, rejects stale or edited terms, validates balances, and adds rewards to current balances atomically.
- The bounded worst-case challenge ledger is under 4 KB. The dense held-job capacity fixtures remain below the unchanged 250 KB cloud-save limit, including challenge history.
- Current-period cards use the existing server exploration calendar. No new scheduling endpoint, admin authority, automatic season launch, paid pass, campaign reset, cosmetic reward system or catch-up mechanic is introduced.

## Verification and release gates

Focused verification covers AEST midnight/Monday boundaries, exact enrollment/end bounds, original-period late extraction, duplicate receipts, stale/forged claims, wallet preservation, rollback on invalid balances, format-33 migration, versionless input, compact/plain restoration, cloud transition protection, explicit recovery, and dense save capacity.

The W82 native-browser cases use disposable guest saves against the actual mounted game server. They exercise the built application in desktop Chromium and WebKit at 390 px and 320 px: unscheduled state, enrollment, old-save migration, full extraction, daily/weekly reward review, repeat-confirm protection, reload, close-out and offline retained claims. Fixtures use production dispatch/resolve/extract actions.

The same acceptance workflow runs all retained W61–W80 browser suites and the shared-dungeon, treasury, vault and lodge suite to check the screens affected by startup module splitting. These community browser cases use isolated test accounts and local HTTPS. A separate `community-postgres.integration.mjs` step checks membership transactions, invitations, profile snapshots, duplicate settlement and the real authenticated production route mount against a disposable PostgreSQL service. The database URL is scoped to that step, and the integration suite refuses non-test database hosts/names. No case uses production accounts, databases, secrets or services. The workflow has read-only repository permissions, builds committed source and verifies its reviewed notes without generating source, stamping notes, pushing or deploying.

Before release, require the normal full Web build/regression and server suite, the exact-commit native-browser gate, reviewed patch notes bound to built assets, updated player wiki, and reviewed batch. After an authorized merge, verify the matching deployment and HerbyBot's corresponding visible patch notes before reporting the update live. No production season settings are changed by W82.
