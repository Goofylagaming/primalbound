# W84 candidate — Season Zero titles

Release status: private draft candidate. This document is the player guide and verification contract. Shipping titles does not schedule or launch Season Zero.

## Player guide

Open **Expedition Operations → Discoveries & Relics → Season Zero**. The three existing milestones are unchanged:

| Milestone | Discoveries claimed | Reward | Title |
|---|---|---|---|
| Trail Seeker | 3 | 200 Bones and 1 Shard | Trail Seeker |
| Discovery Keeper | 9 | 600 Bones, 2 Prime Essence and 2 Shards | Discovery Keeper |
| Season Zero Pathfinder | 18 | 1,500 Bones, 5 Prime Essence and 3 Shards | Season Zero Pathfinder |

Review a milestone, then confirm it once. The Bones, Prime Essence and Shard amounts are the same as before. The confirmation also stores that cosmetic title. It is not equipped for you.

If you already claimed one or more of these milestones, the matching titles are added the next time that save is opened. The game reads the claim record only. Season points that were never claimed do not create a title, and the upgrade does not pay or spend Bones, Prime Essence or Shards again.

Open **Expedition Profile** to equip one earned title, or to remove the equipped title. Review the change, then confirm it. Pack power stays the same. The pack share code still describes formation, species, talents, behaviours, gear names and Prime mastery only.

Community profiles, showcase options and pack share cards do not show these titles. Titles have no border, portrait or combat effect. Daily and weekly Season Challenge rewards stay supplies; they do not grant titles.

Season Zero remains unscheduled until an authorised operator publishes dates. A paused enrollment and a closed season both keep titles you already earned. You can still claim a milestone you have already qualified for after the season closes.

## Save compatibility and recovery

Save format **35** adds `operations.seasonRewards` for an enrolled Season Zero record that has at least one claimed milestone:

| Field | Meaning |
|---|---|
| `version` | Always `1`. |
| `start` | The same Season Zero start already stored on the exploration ledger. |
| `earned` | Title ids in milestone order, exactly matching the claim bits. |
| `equipped` | One earned id, or `null`. Upgrade and a new claim leave this empty. |

The ids are `trail-seeker`, `discovery-keeper` and `season-zero-pathfinder`. The companion chronicle id `pathfinder` is a different title and is not reused.

Older supported saves migrate without creating a record when no milestone has been claimed. A format 34 or older save that already contains this record is rejected, as is a versionless save carrying one. Malformed records, including extra fields, a mismatched start, titles that do not match the claim bits, or an equipped id that was not earned, fail closed and leave the original save unchanged.

Compact and plain saves preserve the record. The existing format-upgrade archive keeps the format 34 bytes before the first format 35 write. Normal cloud synchronization rejects a missing record after claims exist, a dropped earned id, a changed season start, a record labelled with an older format, and a format downgrade. Changing only which earned title is equipped is allowed. Explicit archived recovery remains available. No server title ledger, public API or database schema change is added.

## Implementation contract

- Titles come from the three existing `SEASON_REWARDS` rows. Challenge rewards, borders and artwork are out of scope.
- Backfill and validation use claim bits. Raw season points never grant a title.
- The milestone confirmation still pays its existing reward once, then stores the title unequipped. A second confirmation pays nothing.
- Equip and unequip run only from Expedition Profile, through a fresh review of the saved record. A stale review is rejected.
- `combatPower`, pack share codes and community profile snapshots do not read the title record.
- Season Zero is not given dates by this candidate. Pause and close do not delete earned or equipped titles.
- Cloud validation must not drop earned ids, rebind `start`, or accept a lower save format over a newer one.

## Verification and release gates

Focused tests cover the catalog mapping, format 34 backfill for no claims, one claim, two claims and all three claims, refusal of points-only grants, one payout, idempotent restore, malformed and disguised records, equip and unequip with a stale review, pause and close, unchanged combat power and pack share codes, and the absence of season titles on community snapshots.

The W84 browser cases use disposable guest saves against the mounted game server. They exercise the built application in desktop Chromium and WebKit at 390 px and 320 px: the unscheduled season, format 34 partial backfill, a single milestone claim, equip, unequip, reload, a closed season that keeps an equipped title, and a community page that does not show the title. The same workflow reruns the retained W82, W83 and W61–W80 browser suites. PostgreSQL is limited to the workflow's disposable databases. No case uses production accounts, databases, secrets or services. The workflow has read-only repository permissions, builds committed source and verifies its reviewed notes without generating source, stamping notes, pushing or deploying.

Before release, require the normal full Web build and regression, the server suite, the exact-commit native-browser gate, and reviewed patch notes bound to built assets. After an authorized merge, verify the matching deployment and HerbyBot's corresponding visible patch notes before reporting the update live. No production season settings are changed by W84.
