# W34.1 stamina adjustment

All 30 existing routes now charge half their previous entry stamina, rounded up: 3/4/5/6/8/9 for the original six, and 9–13 for later routes. IDs, gates, encounters and rewards are unchanged. Existing frozen runs are not recharged or refunded. New entry remains a single payment for five floors.

## W33.0 original implementation

# Playable Dungeon Expeditions — W33.0

The existing 30 routes retain their IDs, stage gates, 5–25 stamina costs, currency rewards and first-clear shard bonuses. Entry now starts a persistent five-floor expedition. It does not resolve an immediate party-power comparison.

## Run contract

- Entry validates the selected formation, mission availability, stage and stamina. A reviewed snapshot freezes companions, equipment, camp combat bonuses, ascension, five encounters, currency rewards and one gear roll. Entry spends stamina once and records one attempt. Mission availability is checked again before each floor; a crew member sent away later must return before continuing.
- Floors use the normal combat engine, including individual Health, support abilities, equipment sets, guardian telegraphs and mutant specials. Floor 3 is an elite; floor 5 is the named Guardian. Veilstalker Warrens uses the Veilstalker form and camouflage mechanic for its final fight.
- Health carries forward. After a non-final victory, living companions recover 20% maximum Health, rounded up and capped at maximum. Downed companions remain down. Dead crew members do not supply pack or formation synergies.
- Each result is bound to its run identity and floor index. A result cannot resolve twice, advance another run, grant campaign progression, or award campaign DNA/loot.
- Between-floor checkpoints can resume after loading. Loading a started, unfinished fight changes it to an interrupted run that can only retreat. Time passing never clears floors. Full-clear rewards and the frozen item remain collectable after loading.
- Collection removes the active run in the same save transition that grants all rewards. Full storage, duplicate gear identity or unsafe wallet totals reject the whole collection and leave cargo pending. A retreat or defeat grants half the full Bones reward multiplied by cleared floors / five, rounded down; it grants no Essence, Shards or gear and never refunds stamina.
- Full clears retain the previous currency rewards and once-only first-clear bonus. Tier 2–10 routes now guarantee one non-set Legendary item from the route's tier, gated by the campaign stage actually cleared at entry. Tier 1 keeps its original cleared-stage gear pool.

## Save and loading

Format 15 adds the active run, run serial and last report to the existing dungeon record. Old clear counts, attempts and best floors migrate without retroactive rewards. Current party changes do not alter an already prepared crew. Dungeon data and action modules load on demand; only lightweight save IDs and recovery logic enter the startup bundle.

## Verification

`web/tests/dungeonRuns.test.mjs` covers all route identities, real combat across 10 deterministic seeds per route, entry and stale-review guards, snapshots, attrition, duplicate results, partial retreat, once-only collection, capacity/overflow rejection, tier gear gates and a separate-process checkpoint reload. Prepared-team simulations are regression fixtures, not guaranteed win probabilities for arbitrary player packs.
