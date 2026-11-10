# Shared Dungeons & Clan Lodge — cooperative gameplay candidate

Status: development only, building on W80 PR #150 at `ad7fe7ff0e9a07b1e54081bf84522b73762bc61a`. This is not a production release. The previous W71–W80 candidates and their rollout requirements remain dependencies. Premium remains a deferred design; no checkout or paid feature is added.

## Play the shared loop

Open **Community → Shared Dungeons & Lodge** after signing in. Existing packs and privacy controls remain. Register a dinosaur in **My Expedition Companion** from your latest stored cloud save. Its name, species and role are retained, but co-op statistics come from server-owned experience/equipment, not editable solo values. Changing the registered dinosaur preserves the account's earned co-op progression; it cannot reset supply balances. The original solo save and revision never change.

Any pack member can prepare **Ironroot Depths**. Two or three members join the same lobby and each explicitly chooses their offline behaviour and zero to two personal rations/tonics. The party leader or an officer starts only when everyone is ready. All supplies are rechecked and charged in one transaction: a single underfunded member cancels the entire charge. No purchase or entry fee is required; zero supplies is valid. Lobby reservations last 30 minutes. One shared lobby/run may be prepared per clan at a time, up to six preparations per UTC day; the daily cap includes cancelled preparations.

The party shares three enemies: Rootbound Hunter, Ironroot Sentinel and Heartwood Guardian. All ready companions act on the same enemy health pool every 15 server seconds. Guard redirects/reduces enemy damage, Scout exposes the enemy to additional party damage, Recover helps the weakest living ally, and Assault deals direct damage. Balanced automatic orders counter the server stance; Guardian, Scout and Support behaviours specialise. Every player may review an order for their own next unresolved round. Server time and current revisions prevent changing a closed round.

Rations add 15 starting Health each. A committed tonic restores 35 Health when that companion falls below half Health. These are optional personal provisions. After departure, frozen supplies and power do not change with inventory or solo-save edits. An active run cannot be cancelled by a leader to confiscate someone else's rewards. The run is bounded to 40 rounds; there is no permanent dinosaur death.

### Offline behaviour

The database stores the deadline, orders and shared state. The server deterministically catches up elapsed rounds when an authenticated participant/pack member refreshes or reopens the page. An open page checks approximately every five seconds. This is offline catch-up, not a claim that a new always-running worker has been installed. Outcomes and rewards remain the same whether processed one round at a time or after a long absence. At most 40 rounds are resolved in one transaction.

Departing or removed participants lose their ability to issue new orders but their already-consented companion continues automatically and receives its earned personal checkpoint rewards. Rejoining does not restore an old frozen membership slot or quartermaster grant. Owners must finish/catch up the active dungeon before dissolving a pack; personal progression survives dissolution.

## Rewards

Each cleared room grants every committed participant one Ironroot timber, one Guardian stone and one co-op experience when the run settles. A loss retains only cleared-checkpoint rewards. A complete sheltered run additionally grants the clan **10 Clan Credits, six timber and three stone**; a complete hazardous run grants **14 Credits, eight timber and three stone**, with harder shared enemies. A partial clear grants no full-clear treasury award. These are candidate balance values, not validated retention/economy claims.

Personal and clan allocations are separate; no damage-weighted winner takes all, and no hidden tax is taken from personal rewards. Settlement, all participant bags, the vault, treasury and terminal receipt commit atomically. Repeating the request cannot pay again. Server-earned experience grants one level per six experience, capped at level 10. Account-bound equipment contributes its stated bonuses. Neither co-op materials nor Clan Credits can be manufactured by importing an old solo backup.

## Treasury and vault

**Treasury & Vault** separates spendable Clan Credits, lifetime Credits earned, and existing weekly ranking points. Credits pay only for clan upgrades; there is no personal credit withdrawal, cash conversion, interest, direct purchase or real-money transfer.

The first restricted item catalogue is timber, stone, rations and recovery tonics. Donations move actual server-owned personal items into clan ownership. Donations are not refundable on departure. Existing solo items are deliberately not accepted. An ordinary member can withdraw up to four common supplies (rations/tonics combined) per UTC day; material reserves and shared purchases require the owner or an explicitly appointed quartermaster. Being an officer alone is not spending authority. Permissions are checked at commit and attach to a particular membership, not forever to an account.

The vault starts with **24 stacks**, at up to ten items per stack. Storehouse levels expand it to **48, 72 and 120 stacks**. A full vault rejects voluntary deposits without deducting anything. Automatic dungeon rewards that do not fit go to protected overflow, which cannot be spent until explicitly collected into enough free space. All members can inspect the latest transaction history; durable audit rows remain stored separately from the display limit.

## Lodge and workshop

| Facility | Price | Effect |
|---|---|---|
| Workshop level 1 | 10 Credits + 6 vault timber | Unlocks provision and personal gear recipes |
| Storehouse level 1 | 20 Credits + 6 timber | 48 vault stacks |
| Storehouse level 2 | 40 Credits + 12 timber | 72 stacks |
| Storehouse level 3 | 80 Credits + 24 timber | 120 stacks |

Workshop recipes: two rations cost one timber and one stone; a tonic costs two timber and one stone; a personal Fang Charm costs three timber and two stone (+2 Attack); a personal Hide Wrap costs two timber and three stone (+10 Health). Personal gear equips automatically, may be owned only once and cannot be changed during a reserved/active run. Provisions can be crafted from personal materials into a personal bag or by an authorised quartermaster from vault materials into the vault. Ownership is stated in the confirmation.

Facility upgrades are clan property and non-refundable. Spending never reduces lifetime Credit earnings or the existing weekly ranking score. There is no shared-equipment loan system, arbitrary item trading, market, bank interest or recurring premium charge in this first implementation.

## Technical and verification boundaries

The new record kinds use the existing protected community transaction store and indexes in the existing account database. No additional table or runtime dependency is required. Web save format remains **33** and its existing cloud size cap is unchanged. Existing Web/World separation, backup-health gate, current session, same-origin JSON intent, expected-account binding, revision and actor-bound retry rules continue to apply. The same additive community tables must be included in deployment backups. A database rollback must be coordinated across all community records; restoring only a solo save does not restore a bank balance.

New SQLite/HTTP tests cover true shared simulation, lost/complete rewards, atomic charge failure, replay/restart, concurrent withdrawals, permission revocation, kicked/rejoined membership, full vault and overflow, recipe ownership, unchanged solo saves and authenticated HTTP rejection. Explicit PostgreSQL integration and built-UI Chromium/WebKit suites are included. Read their actual execution results before reporting passes. A local managed Chromium navigation block is not a browser pass.

Still outside this batch: multiple dungeon maps, mid-run route voting, shared equipment loans, separately equipped multi-slot gear, scheduled repeat parties, additional lodge buildings, realtime networking and independent anti-cheat/load certification. The two named facilities and one shared dungeon are functional; other conceptual lodge buildings are not claimed delivered.

Release only after exact final-source Web/cloud/PostgreSQL/native-browser verification, controlled dependency rollout, moderator configuration, published full player guide and the existing single HerbyBot announcement receipt. Do not enable production Community, schedule Season Zero or take premium payments merely to test this candidate.
