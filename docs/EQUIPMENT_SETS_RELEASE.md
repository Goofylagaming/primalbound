# Equipment Sets & Targeted Hunts — 21 October 2026

Built from the deployed Skills release `131bca27b8299073c30c86694cea2787adaaa7cc`. The superseded parallel skills retry is not merged or used.

## Gameplay

Four original equipment sets, each with a weapon, armour and relic variant in Expedition Tiers 2–10: 108 new item definitions. Old equipment IDs, item levels, locks, inventories and all skill/workshop fields remain unchanged. Tiers may be mixed, but matching pieces must occupy distinct slots on the same dinosaur. Two-piece bonuses apply to that dinosaur's total equipment contribution, not its base attributes.

- Twinfang: two pieces add 12% equipment Attack; three pieces add a 25%-of-Attack burst every third campaign round.
- Ironhide: two pieces add 15% equipment Health; three pieces reduce incoming campaign attacks by 10%, including guardian sweeps and mutant specials (subject to normal integer rounding/minimum damage).
- Venomheart: two pieces add 8% equipment Attack and Health; three pieces add 12%-of-Attack venom damage to every strike. This is on-hit damage, not a persistent damage-over-time debuff.
- Lifebloom: two pieces add 12% equipment Health; three pieces heal the most injured living pack member, including the wearer, for up to 2% of the wearer's maximum Health after attacking. It cannot revive dead units or overheal.

Three-piece effects run in the campaign turn-based combat engine and, from W33.0, playable dungeon floors. Titan challenges and stamina sweeps do not simulate those special effects. Two-piece equipment stats flow into existing power calculations. Equipment and effects are frozen when a campaign battle starts.

## Targeted drops

Each mutant victory replaces its ordinary random equipment drop with one tier-matched set piece. Dedicated sources: Two-Headed Tyrant → Twinfang, Ironjaw → Ironhide, Void Stalker → Venomheart, Frosthowl → Lifebloom. Shared sources: Rex–Raptor Chimera → Twinfang/Lifebloom; Abyss Splicer → Ironhide/Venomheart. Shared sets are equally likely; each of three slots is equally likely. Duplicate pieces are possible.

Replays and cleared-stage stamina sweeps use the same targeted loot. Existing first-clear tier artifacts remain additional rewards; one-time DNA cannot be duplicated by replay. No retroactive loot is injected. Already-cleared bosses can be revisited for the new sets.

Capacity checks require two free slots for a first-clear mutant fight, one for a replay and one per sweep run. Insufficient-space sweeps return before spending stamina. This is client-side game logic, not server-authoritative economy enforcement.

## Interface

Armoury has an original Set Field Guide, tier/companion selection, owned-slot tracking, all source stages and shortcuts to preview or revisit sources. Locked-stage previews never change campaign progress or bypass battle eligibility.

Equipment cards compare total equipment Attack/Health including set-stat bonuses, show gained/lost set thresholds and require a confirmation before manual set-breaking replacement. Search by name and filter by set. Auto-equip conservatively improves Attack + Health/5 while preserving existing active set thresholds and not stealing another dinosaur's items. It does not evaluate every combat matchup or automatically assemble a whole new set.

Campaign encounter details show targeted loot tables. Combat displays the active sets. Existing lock and breakdown protection still applies to new items. Breakdown buttons now use the Outpost palette rather than browser-default controls.

## Validation

175 game/domain tests passed: the original 154 plus 21 set, source, capacity, reward, combat-effect and save-compatibility tests. Seven account-core tests passed locally; the full server suite is also run by the Render build. Vite production build passed.

Chromium checked the compiled production JS/CSS at 1440, 820, 390 and 360 pixels with a synthetic local save. Verified set-guide sources, locked-stage gating, set-breaking confirmation/cancellation, equipment comparisons, filters, gear protection and the combat set indicator. No runtime page errors or document-width overflow occurred. Tests ran in an isolated document because normal browser URL navigation was blocked by browser policy; account responses/storage were test doubles and unavailable external artwork/fonts were not loaded. These are not authenticated production cloud-save round trips. Live deployment checks are reported separately.

No credentials, account records, database schemas, service configuration or existing player saves were directly modified. No human-character conversion, weekly contracts or new portrait batch is included in this release.
