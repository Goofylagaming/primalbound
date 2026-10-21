# Weekly Fieldwork & Breeding Planner

Base: `79d36894d18dab41ddf98d89e3189c3c9e2e7355` on `ai/primalbound-independent-web` (Equipment Sets). The superseded skills retry is not used.

## Weekly field contracts

A new Field Contracts activity, navigation reward badge and Outpost summary expose six automatically tracked objectives. The board resets Monday at 00:00 UTC; unclaimed rewards expire at that reset. Contracts do not need to be accepted. A featured survey biome is selected from biomes unlocked when the week is initialized and remains fixed for that period.

| Contract | Target | Reward |
|---|---|---|
| Trails of the Wild | 25 campaign victories, including sweeps | 2,500 Bones + 5 Prime Essence |
| Stock the Outpost | 180 completed gathering cycles | 1,200 Bones + 8 Herbs |
| Tools of Survival | Collect 10 items from orders completed this week | 1,500 Bones + 10 Stone |
| A New Bloodline | Hatch one egg | 2,000 Bones + 5 Shards |
| The Weekly Survey | 15 wins in the featured biome | 2,000 Bones + 5 Prime Essence |
| Anomaly Watch | Three mutant guardian wins (Tier 2 required) | 5,000 Bones + 8 Prime Essence + 10 Shards |

Successful game actions credit progress. Merely viewing, previewing, starting or cancelling work does not. Gathering cycles use their completion times, including the eight-hour cap and paused fractions. An order completed before the contract week can still pay its normal output but does not count towards a new weekly goal. Hatch progress is earned when the hatchling is collected. Repeated reward claims and stale weekly buttons are rejected; bulk claims are atomic. A backwards clock does not reopen old claimed weeks.

The optional `weekly` field is additive to version-7 saves. Old saves enrol with zero counters; historical currency balances, victories or creatures are not converted into rewards. Existing skill/workshop fields, active orders, inventory locks, equipment sets, dinosaurs, DNA and account settings remain unchanged. Progress remains client-calculated, not a server-authoritative multiplayer economy.

## Breeding planner

The Hatchery shows a non-random preview of the existing breeding rules: each parent's species has 50% probability (combined to 100% for two individuals of one species), inherited gene combinations and stat bonuses, parental mutation weights, generation, exact incubation, resource costs and six-hour parental rest. No new hybrid is created by normal breeding; DNA Lab evolution remains separate.

A mutation is inherited with the existing 28% roll when the parental pool is nonempty. At most one mutation is inherited. Duplicate parental entries retain their actual selection weights. Gene previews likewise retain duplicates and combine equivalent unordered outcomes. No mutations means a 100% no-mutation outcome. Existing eggs, breeding odds, costs, cooldowns and random-call order are preserved.

Creating an egg now requires review and confirmation. Changing a parent clears the review. Previewing and cancelling spend nothing. The final action validates the latest save before spending resources.

## Validation and deployment

The prepared package passed 214 game/domain tests (175 existing plus 39 weekly and breeding tests), seven account-core tests and a Vite production build. Prior browser checks exercised all 15 activities at widths 1440, 820, 390 and 360 with synthetic saves and mocked account endpoints. They covered weekly claims/reloads, breeding confirmation, gathering/crafting/hatching/sweep/battle credit and existing equipment-set navigation, with no reported runtime page errors or viewport overflow. External font/art availability and an authenticated live cloud-save round trip were not verified by those isolated browser checks.

This release pipeline additionally installs the existing server dependencies and runs the full server suite before committing the integration. Published commit, full test counts and Render/public-asset checks are reported only after the checks complete. No live player account or database is directly modified by development or deployment checks.

Further portrait batches, broader campaign balance work, clans and a human-adventurer conversion are separate work, not part of this release.
