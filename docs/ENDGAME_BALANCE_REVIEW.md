# W37 private review — existing Growth and pack preparation

The post-W42 [earned endgame review](EARNED_ENDGAME_REVIEW.md) continues real generated campaign state through Trial, hybrid, research and Frontier acquisition actions. It complements this synthetic feasibility report; it does not change the Growth cap or live balance.

The existing progression already supports 100% natural Growth plus 100% Prime Growth, reaching 200% total. Prime Growth unlocks in 25-point steps after the first four Prime Trial clears. Raising that cap is not supported by the current combat evidence.

## Reproduce

From `web/`, run:

```text
npm run balance:report -- --seeds 20 --output ../.release-evidence/w37-endgame-balance.json
```

The report uses deterministic seeds 1–20, a fixed fixture clock and the actual combat, dungeon, Ancient, crafting, equipment-upgrade and Growth functions. It never reads or writes player saves. The normal test suite checks the full 20-seed report and the legality of its preparations.

## Prepared results

| Group | Scenarios | Successful prepared runs |
| --- | ---: | ---: |
| Campaign tier endpoints and transitions | 19 | 380 / 380 |
| Complete five-floor dungeons, with carried Health and collection | 30 | 600 / 600 |
| Ancient Hunts, through collection | 5 | 100 / 100 |
| Prime Trials, with only prior-rank unlocks | 5 | 100 / 100 |
| Prime Frontier Hunts, with required proof | 5 | 100 / 100 |
| Total | 64 | 1,280 / 1,280 |

Ordinary equipment must unlock at an already-cleared stage. Ancient relics are excluded, including from the older dungeon balance test, which previously checked only a relic’s stage and could borrow a Hunt-locked blueprint. Required Frontier rank-three set equipment comes from Tier 2, before the tested endgame target. No paid boost, hidden Growth increase, mutation or Titan boost is used.

Campaign preparation uses the existing ordinary gear cap of level 10, ten naturally earned talent points per member, and ten Razor Claws plus ten Scale Guard upgrades. These camp tiers are obtained by starting and collecting twenty actual Workshop orders in the simulation; they are not silently injected into the result. Camp orders and gear upgrades spend the existing currencies in the synthetic fixture. The dungeon baseline uses ordinary level 3/5 gear and no Prime Growth. Ancients use ordinary level 10 gear, natural 100% and a Support in the centre. Prime Trials use the original recruits, starter equipment, one awakened Prime and only earlier Trial Growth/mastery unlocks. Frontier preparation uses one Prime at 200% total Growth and the existing required proof.

## Comparison and player-facing response

The report retains a separate campaign comparison with ordinary level 5 gear, unspent talents and zero Workshop pack upgrades. That stripped pack fails several early/middle Tier Apex fights even at natural 100%, while later tiers are more forgiving. These losses are preserved in the JSON; they are not hidden or counted as prepared passes.

This is a preparation and discoverability issue, not evidence that players need Growth above 200%. The gear guide now explains the pack-wide Razor Claws (+10% Attack per tier) and Scale Guard (+12% Health per tier), earned talent investment and free practice. Its Workshop button opens the actual Crafting view with Razor Claws selected, without starting an order or spending resources. Deep-linked recipe details receive keyboard focus and scroll below the fixed HUD.

## Limits and remaining work

These are combat-feasibility fixtures with explicitly prepared resources. They do not measure how long resources take to earn, guarantee success for every species/build, or prove every one of the 10,000 campaign stages. The nineteen campaign targets cover all ten tier endpoints and nine following transitions. Future balance work should examine the early/middle difficulty curve and preparation guidance before increasing stat caps or adding mandatory grinds.

The work remains in private W37. Keep the daily release target and six-hour minimum. The broader roadmap, including remaining companion identity and living-region features, stays active. Notion export remains pending the user’s permission; this report stays local and in the private source repository.


Private W40 follow-up: [CAMPAIGN_SWEEP_REVIEW.md](CAMPAIGN_SWEEP_REVIEW.md) extends campaign feasibility coverage to all 10,000 stages and twenty spread seeds. It does not turn this synthetic preparation review into a grind-time or every-team guarantee.
