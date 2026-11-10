# W73–W75: World discoveries, relic chains and Season Zero

Private development candidate based on `7ad871dc86e6867dc6ea4785ece76489f93f8fc7` (the verified W71/W72 candidate). Not deployed. W70 production is not modified by this work.

## W73 — World discoveries

Open **Expedition Operations → Discoveries & Relics → World Events**. Choose a region, crew and kit through the existing Operations form, then return to the discovery board. Each of the twenty regions receives one seeded discovery for each six-hour UTC window. The available theme is Lost Survey (Survey / clear weather), Predator Migration (Hunt / Predator Density), or Exposed Ruins (Recover / optional biome adaptation). Existing weekend events and ordinary expeditions are unchanged.

The board reads the game server's uncached calendar. It does not fall back to the device wall clock. Calendar previews expire after one minute, with an explicit refresh button. Confirmation obtains a new server calendar and revalidates the selected event, route, crew, costs and latest save before dispatch. A rollover between review and confirmation rejects the stale action without spending. The static-only preview cannot provide this endpoint; use the combined cloud game. Existing held operations remain playable/extractable without the endpoint.

Review shows all three real encounters and their final threat, held Bones and exact Herb/Stone costs, calculated by the canonical operation engine. Dispatch deducts only those supplies and freezes the same snapshots, including W70 bonuses and applicable W72 biome counters. Complete all three encounters and extract to record one discovery. Each region/window credits at most once. Partial or interrupted extraction pays its ordinary cleared cargo but no discovery, relic or season evidence. Failed attempts may retry while their window is open.

Window expiry stops **new dispatches only**. A dispatched run can finish after expiry; its terms, earned cargo and evidence do not disappear. Previously recorded window markers never move backwards.

## W74 — Three permanent relic hunts

A discovery review may track one eligible relic chain. Each successfully completed/extracted discovery advances one matching clue, in order:

| Collection relic | Clue sequence | Explicit one-time claim |
|---|---|---|
| Wayfinder Compass | Lost Survey → Exposed Ruins → Predator Migration | 500 Bones, 2 Prime Essence, 1 Shard |
| Guardian Seal | Predator Migration → Lost Survey → Exposed Ruins | 650 Bones, 3 Prime Essence, 1 Shard |
| Firstlight Tablet | Exposed Ruins → Predator Migration → Lost Survey | 800 Bones, 4 Prime Essence, 2 Shards |

Find a matching current event in another unlocked region or a later window. Without a selected chain, a full extraction still records discovery and eligible season credit, but does not invent a relic clue. After the third clue, review and confirm the relic claim in **Relic Hunts**. Unrelated wallet accrual remains intact; repeated/changed reviews or unsafe balances award nothing.

These are persistent **collection relic records**, not equippable items, new combat bonuses, paid random rewards or transferable assets. The screen distinguishes ready versus already claimed records. Existing crafted/equipped relics are not replaced.

## W75 — Optional 28-day Season Zero

The pilot is implemented but **not automatically scheduled or launched**. An operator can explicitly configure `PRIMALBOUND_SEASON_ZERO_START` on the combined game/cloud service as a canonical UTC ISO timestamp, for example the format `YYYY-MM-DDTHH:mm:ss.000Z`. An unset value means “not scheduled”; invalid configuration returns a server error rather than inventing a start time. Duration is exactly 28 days.

The board shows start/end in Queensland time and requires free, explicit enrollment during that window. No campaign/roster/economy reset occurs. After enrollment, each fully completed discovery **dispatched** within the season adds one point on extraction, capped at 18. Runs dispatched before enrollment do not count. Eligible held runs may complete after season end. Ordinary operations and partially completed discoveries do not count.

| Points | Permanent record title | Explicit one-time reward |
|---|---|---|
| 3 | Trail Seeker | 200 Bones, 0 Prime Essence, 1 Shard |
| 9 | Discovery Keeper | 600 Bones, 2 Prime Essence, 2 Shards |
| 18 | Season Zero Pathfinder | 1,500 Bones, 5 Prime Essence, 3 Shards |

Already earned rewards can be claimed after closing and do not require a new network calendar request. Titles are records in the season panel, not profile publication or combat power. Existing enrollment dates, points and claimed tiers cannot be silently reset by changing server configuration. This is one pilot, not a generic multi-season administration platform or ranked multiplayer economy.

## Persistence, performance and release boundaries

Web format advances to **33**. Missing data in older supported saves grants no fabricated discovery, clue, enrollment or rewards. New ledger data is small, bounded and strictly validated; malformed records fail rather than being silently discarded. Ordinary cloud uploads cannot erase discovery markers, clues, relic claims, enrollment, season points or reward claims. Explicit archived recovery remains separate and preserves the displaced save. World saves remain separate.

The client is still browser-authoritative. Server time establishes supported UI availability and cloud validation rejects future records, but an integrity checksum is not an anti-cheat signature. Do not use these client receipts as trusted co-op contributions or competitive scores.

Contract descriptions and reward actions now load with their relevant screens/actions instead of startup. A frozen fixture and parity tests preserve all six existing weekly contract descriptions, thresholds, rewards and claim behaviour. The original 450,000-byte / 148,000-gzip-byte startup and 250 KB cloud limits are unchanged.

Required before release: exact-head production build and cloud tests; all retained W61–W72 browser cases plus new event/relic/season cases; save migration/raw/compact and clock/expiry checks; correct combined notes fingerprint; coordinated format-33 cloud/browser deployment; full published guide; verified existing HerbyBot announcement flow. No live player writes or season launch are part of this candidate.
