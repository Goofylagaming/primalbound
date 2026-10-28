# Private review — earned starter campaign preparation

This adds development audit tooling, not a gameplay update. It does not change Growth, rewards, equipment, saves, player notes or public release eligibility. Web PR103 and Desktop PR106 remain held.

The earlier [all-stage feasibility review](CAMPAIGN_SWEEP_REVIEW.md) used prepared resources. This audit follows a fresh `newSave` through actual campaign victories, received loot, equipment actions, salvage, Growth purchases, earned talents, Prime awakenings, one-worker gathering and completed Workshop orders. It never loads, edits or exports a player save. The normal 450 starting Bones are the only initial funding.

## Reproduce

From `web/`:

```text
node scripts/earned-progression.mjs --seeds 20 --target 1000 --compare --output ../.release-evidence/earned-progression-20.json
```

Default preparation uses ordinary gear up to +10 and at most ten each of Razor Claws and Scale Guard. These are policy choices, not claims that the game caps these upgrades at ten. The original Rex / Triceratops / Raptor formation is retained. No recruited replacement, Prime Growth, mutation, premium boost, side activity, daily reward or claimed milestone cache is supplied.

The comparison retains +5 and +10 policies without Workshop or gathering. Budget-limited or inventory-limited cases remain explicitly unfinished; command success means the audit completed with valid accounting, not that every policy won. `--max-battles` bounds each case, including failed fights and replays. `--trace` includes individual actions; otherwise each row retains its action count and trace hash. Invalid or repeated flags fail rather than silently changing scope.

Each purchase/claim checks Bones, Prime Essence, Herbs and Stone before and after. Independent tests also reconstruct the currency ledger and received-equipment multiset, check pre-clear equipment provenance, check crafting costs/completion times and reproduce a complete seeded trace despite random item UUIDs. Starter grants are distinguished from received drops; rolled loot that cannot fit is not recorded as received gear.

Reports bind the current commit, whether tracked gameplay is dirty, a SHA-256 of the complete `web/src` tree and the audit sources. They refuse to finish if those inputs change during a run. The twenty seeds are spread through the unsigned 32-bit range and retained in the report. The hash of the tested gameplay tree is `b88bbc659b800e300dbbdf51cc2ed5cb7638a0cc10b959bfe4f9c0fb60048bdc`, unchanged from held W41.11 parent `6b070eb07c350b1f695bebc6e5fa8262895fe0ab`.

## Observed first-tier results

Twenty spread seeds per policy, target Stage 1,000, budget 5,000 battle attempts per case:

| Policy | Target clears | Highest cleared stage | Attempts per case |
| --- | ---: | ---: | ---: |
| Ordinary gear up to +5, no Workshop | 0 / 20 | 949–999 | 5,000 |
| Ordinary gear up to +10, no Workshop | 0 / 20 | 999 | 5,000 |
| Ordinary gear up to +10, earned Workshop preparation | 20 / 20 | 1,000 | 1,009–1,013 |

The prepared runs first lost at stages 800–900, then gathered/crafted as needed. They completed 9–13 actual Workshop orders, spending 1,820–2,620 Bones, 25–35 Stone and 32–48 Herbs. Every run had all three members naturally grown at the Stage 300 checkpoint, purchased through actual Growth actions. Three awakenings each spent their earned Prime Essence. No Prime Growth was used. Final Bones balances remained approximately 36.82–36.83 million; these policies are not stalled by a Bones shortage at the end of Tier 1.

This supports improving preparation visibility before raising power caps. The existing guide already explains pack-wide Workshop tiers and links to crafting. The audit is evidence that the tested starter policy can acquire useful preparation, not proof that the current guide is sufficiently discoverable to players. It also does not establish that every starter formation or later tier has the same balance.

## Timing interpretation

The model uses the actual current UI battle cadences: 940 ms per round by default, or `--round-ms 450` / `240`. It advances one simulated clock during fights, serial crafting waits and required gathering waits. Gathering claims use the existing one-worker rules, partial cycles, skill/mastery gains and eight-hour cap. Switching activities settles the previous worker's real production; no second worker or invented materials are added.

The prepared twenty-seed runs at 940 ms measured 68.90–121.63 **simulated** minutes, including 21.78–70.64 minutes of explicit gathering waits. This is not observed human completion time. It omits decisions, clicking, loading/rendering delays, pauses and other activities; alternative preparation/order choices can also change it. Do not turn these durations into a daily progression promise or universal grind-time claim.

## Remaining balance work

- Extend earned policies through the Tier 1 → Tier 2 transition and early/middle Guardian difficulty, retaining failed/stalled paths.
- Investigate legal Support recruitment, deliberate set preparation and Workshop choices before attributing a stall to Growth limits.
- Compare resource sinks across a broader collection, offspring and later Prime progression; a three-member campaign policy does not measure those costs.
- Assess preparation guidance from real player feedback separately from this engine model.

Current evidence continues to support preserving the existing 100% natural plus up to 100% Prime Growth cap. The older full campaign sweep remains combat-feasibility evidence; this new first-tier review does not convert it into an earned 10,000-stage progression proof. All public-release holds, reviewed-note checks and save-API ordering remain in force.
