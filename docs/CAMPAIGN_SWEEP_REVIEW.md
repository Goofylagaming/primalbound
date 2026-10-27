# W40 development — all-stage campaign feasibility audit

This is private audit tooling, not a gameplay release or a change to enemy stats. Parent: verified W39 candidate 7d0bd3f914ecd30a4415ea260181e3028f9e843d. W39 stays frozen and held for its release batch.

## Reproduce

From `web/`:

```text
npm run balance:campaign -- --seeds 20 --output ../.release-evidence/w40-campaign-sweep-earned-20.json
```

The report runs the actual combat engine for every campaign stage, with twenty distinct deterministically spread unsigned 32-bit seeds per stage. It retains every stage's results, actual seed values, gear bands and tier totals. Normal regression also covers all 10,000 encounters with three spread seeds. Explicit ranges are supported and labelled as partial coverage; invalid ranges cannot silently skip encounters. The default range follows the actual catalog length.

## Preparation and scope

The fixed formation is Triceratops / Spinosaurus / Tyrannosaurus, natural Growth 100%, three original Prime awakenings and zero Prime Growth. Spinosaurus is available from frontier 1. The fixture is synthetically funded and does not measure the time or convenience of recruitment, Growth, awakening or upgrades. It never reads or exports player saves.

Prepared equipment is ordinary pre-clear gear at +10, with only the original natural talent budget and ten actually started/collected Razor Claws and Scale Guard orders each. Stage 1 uses only the granted starter items; later gear must both unlock and have an actual reward source before the target stage. The tool probes the real campaign loot and first-clear reward functions, rather than guessing from the catalog level gate. Repeatable drops allow repeated acquisition; once-only rewards are quantity-limited across all three members. Actual upgrade actions fund +5/+10 gear. Sets, Ancient relics, mutations and Titan boosts are excluded. Immutable preparations are cached by actual gear-availability band, but the target stage and encounter are evaluated separately for every fight. Tests compare isolated stages against cached runs across gear/tier transitions.

The comparison keeps the same natural Growth and awakenings but ordinary +5 gear, unspent talents and no camp upgrades. Its losses and stalls are retained. Each campaign encounter starts with fresh health. Side activities and other formations/RNG outcomes are outside this sweep; the older 64-scenario report still covers dungeons, Ancients, Trials and Frontier.

The initial level-gate-only fixture was superseded before its results were accepted: it could equip new-tier gear at stage 1002 before its first possible campaign reward at 1010. The corrected source/quantity model retains the same overall win totals; tests guard both the first-source boundary and finite one-time rewards. Earlier generated reports without source provenance are exploratory, not the final evidence.

## Observed twenty-seed results

Prepared: **200,000 / 200,000 wins**, all 10,000 stages, no stalls. Comparison: **192,391 / 200,000 wins**; 736 stages lost at least one tested comparison fight. Every comparison loss was in Tiers 1–6. The lowest prepared finishing health was 16.54%, in Tier 2. A final full-health result can include Support healing and does not mean no damage was taken.

| Tier | Prepared wins / 20,000 | Comparison wins / 20,000 | Lowest prepared finishing health |
| --- | ---: | ---: | ---: |
| 1 | 20,000 | 19,535 | 61.73% |
| 2 | 20,000 | 16,682 | 16.54% |
| 3 | 20,000 | 18,163 | 40.51% |
| 4 | 20,000 | 18,796 | 59.15% |
| 5 | 20,000 | 19,353 | 73.88% |
| 6 | 20,000 | 19,862 | 80.04% |
| 7 | 20,000 | 20,000 | 92.73% |
| 8–10, each | 20,000 | 20,000 | 100% |

## Roadmap decision

No increase to current Growth caps is justified by these results. Existing 100% natural plus up to 100% Prime Growth remains sufficient headroom; the campaign feasibility fixture did not use the extra Prime Growth at all. This is evidence for the tested preparation and seeds, not every team, a natural progression model or a statistical win-rate guarantee. The next balance investigation should measure resource/preparation pacing and early/middle Guardian transitions before changing global power.

The audit led to persistent player-paced field opportunities: migration, resource exposure and optional danger decisions. They are implemented separately in the W40 candidate; current source/browser gates are recorded in [FIELD_OPPORTUNITIES_CONTRACT.md](FIELD_OPPORTUNITIES_CONTRACT.md). The audit alone does not prove event battles or public delivery. Preserve the release-batch gates before merging into an auto-deploy branch.
