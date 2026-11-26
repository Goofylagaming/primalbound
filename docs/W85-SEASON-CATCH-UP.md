# W85 candidate — Season catch-up

Release status: private draft candidate. This document is the player guide, patch-notes draft and verification contract. Shipping catch-up does not schedule or launch Season Zero.

## Player guide

Open **Expedition Operations → Discoveries & Relics → Season Zero**. Daily and weekly discovery goals are unchanged:

| Challenge | Requirement | Reward | New period begins |
|---|---|---|---|
| Daily discoveries | Fully extract three eligible world discoveries | 300 Bones and 3 Herbs | Every day at 00:00 AEST |
| Weekly discoveries | Fully extract twelve eligible world discoveries | 1,200 Bones, 3 Prime Essence and 2 Shards | Monday at 00:00 AEST |

The dispatch time still chooses the day and week. One eligible discovery can advance both goals. Partial extraction, ordinary operations, dispatches from before you enrolled, and new dispatches after the season closes do not earn challenge progress.

**Season catch-up** is a separate card under the daily and weekly cards. It lists missed days and weeks since you enrolled. A missed period is a closed period that was not claimed from its own discoveries. The card shows how many daily and weekly rewards remain, out of 29 and 5, with the enrolment and season-end times in Australian English and AEST.

Three extra discoveries recover one missed day. Twelve extra discoveries recover one missed week. Extra discoveries are only those above a period's own goal. A discovery cannot both fill its own period and count as extra, and the same discovery is not counted twice within a day or within a week. Recovery starts with the oldest missed period. The reward is the normal reward for that period.

Review the catch-up reward, then confirm it once. Nothing is paid automatically. There is no login streak. A second confirmation pays nothing. If the discoveries change before you confirm, the review is rejected and you review it again.

Joining late starts catch-up on the enrolment day. Earlier days stay closed. Lifetime discoveries and season points from before Season Challenges do not fill missed periods.

After the season closes, a discovery that was already dispatched can still be extracted. Extra discoveries from that extraction can still recover a missed period. A new dispatch after closing earns nothing. The current day and week still need a fresh server calendar. Rewards that are already earned, or already catch-up ready from saved discoveries, can be claimed offline.

The 18-point Season Zero milestones and their titles are unchanged. Catch-up does not grant a title, border, artwork or combat power.

## Patch notes draft

These notes are the candidate copy. They are not a published announcement.

- Missed Season Zero days and weeks are listed on a separate catch-up card.
- Three extra discoveries recover one missed day. Twelve recover one missed week.
- Recovery starts with the oldest missed period. Each discovery counts only once.
- Review and confirm each reward. Nothing is paid automatically, and there is no login streak.
- The season still pays at most 29 daily rewards and 5 weekly rewards.
- Joining late does not restore days from before you enrolled.
- Older saves open in this version. An older version cannot read a catch-up claim.

## Save compatibility and recovery

Save format **37** does not add a season-challenge field. `operations.seasonChallenges` stays version 1, with `start`, `enrolled`, `receipts`, `dailyClaims` and `weeklyClaims`. Catch-up is derived from those receipts and claims. A claim below its own period's target is valid only when oldest-first surplus covers that period.

Format 36 readers reject a claim below its own target and would treat that save as corrupt. Format 37 is therefore required. A format 36 save upgrades on load without paying rewards or inventing claims. The existing format-upgrade archive keeps the format 36 bytes before the first format 37 write. Cloud history keeps the pre-upgrade row in the same way as earlier format upgrades.

A format 36 label on a catch-up claim is rejected. Cloud validation still rejects lost receipts, lost claims, receipts moved between AEST buckets, future evidence, claims above 29 daily or 5 weekly rewards, surplus used twice, a format downgrade, and malformed records. A catch-up claim for a period that has not ended is rejected. Explicit archived recovery remains available. No new server route or table is added.

The measured dense 947-item bag, including the Season Zero record, is **239,760 bytes** at format 37. That is the same size as format 36, with 10,240 bytes of headroom under the unchanged 250,000-byte cloud limit. The 260 KB request limit and the 947-item bag cap are unchanged.

## Implementation contract

- The catch-up card is separate from the daily and weekly cards. It does not rewrite a period's own progress.
- Surplus is `max(0, receipts − target)` for each period. Targets remain 3 and 12. Rewards remain the existing supplies.
- Oldest missed period first. The same receipt cannot satisfy a period and also count as surplus in that cadence.
- Claims stay review-then-confirm, once per period. A stale review fails. There is no automatic payout.
- Total claims, on time and caught up, cannot exceed 29 dailies and 5 weeklies.
- Enrolment is inclusive and the season end is exclusive. Pre-enrolment days and pre-W82 totals are not backfilled.
- Current-period cards still require a fresh server calendar. No device clock selects a new period.
- Season dates, the paid pass, titles, borders, artwork, combat power, the 18-point milestones, bag capacity and desktop/Steam are out of scope.

## Verification and release gates

Focused tests cover oldest-first recovery, surplus-only counting, no double counting, the 29/5 cap, the enrolment boundary, post-close in-window extraction, a rejected post-close dispatch, idempotent claims, stale reviews, format 36 migration, malformed records, and the cloud transition protections.

The W85 browser cases use disposable guest saves against the mounted game server. They exercise the built application in desktop Chromium and WebKit at 390 px and 320 px: a format 36 upgrade with no invented claim, a closed season whose held in-window extraction supplies the missing extra discovery, one catch-up claim, a rejected double confirmation, reload, and no horizontal overflow. The same workflow reruns the retained W84, W83, W82 and W61–W80 browser suites. PostgreSQL is limited to the workflow's disposable databases. No case uses production accounts, databases, secrets or services. The workflow has read-only repository permissions, builds committed source and verifies its reviewed notes without generating source, stamping notes, pushing or deploying.

Before release, require the normal full Web build and regression, the server suite, the exact-commit native-browser gate, and reviewed patch notes bound to built assets. After an authorized merge, verify the matching deployment and HerbyBot's corresponding visible patch notes before reporting the update live. No production season settings are changed by W85.
