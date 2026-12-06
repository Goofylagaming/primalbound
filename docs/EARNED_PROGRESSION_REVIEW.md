# Private review — earned starter campaign preparation

This adds development audit tooling, not a gameplay update. It does not change Growth, rewards, equipment, saves, player notes or public release eligibility. Web PR103 and Desktop PR106 remain held.

The earlier [all-stage feasibility review](CAMPAIGN_SWEEP_REVIEW.md) used prepared resources. This audit follows a fresh `newSave` through actual campaign victories, received loot, equipment actions, salvage, Growth purchases, earned talents, Prime awakenings, one-worker gathering and completed Workshop orders. It never loads, edits or exports a player save. The normal 450 starting Bones are the only initial funding.

## Reproduce

From `web/`:

```text
node scripts/earned-progression.mjs --seeds 20 --target 1000 --compare --output ../.release-evidence/earned-progression-20.json
```

Default preparation upgrades naturally obtained equipment up to +10 and uses at most ten each of Razor Claws and Scale Guard. Tier 1 has ordinary gear; later routes can also use genuinely earned mutant-set pieces and their active bonuses. These are policy choices, not claims that the game caps these upgrades at ten. The original Rex / Triceratops / Raptor formation is retained. No recruited replacement, Prime Growth, mutation, premium boost, side activity, daily reward or claimed milestone cache is supplied.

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

## Legal inventory decisions

The original full-campaign probe at audit commit `64bf1fb7dd54464a965be8900155c76da19a5dba` retained every set spare. All twenty runs stopped at inventory capacity after clearing stages 3,539–3,639. Those records remain preserved; this was an artificial policy boundary, not evidence that the live game needs a bigger inventory or higher Growth.

The extended audit accepts `--inventory keep-all` to reproduce that policy and defaults to `--inventory keep-best-three`. The latter keeps equipped, locked, Ancient and unknown gear protected. For each set and slot, it retains the three strongest unlocked unequipped spares, ranked by the actual upgraded equipment contribution (Attack + Health/5), with stable catalog/order ties. Mixed-tier pieces are legal in the game. Different sets and slots are kept separate. Remaining duplicates and ordinary unequipped extras are passed to the actual salvage transaction, which grants its normal Bones/Stone and rechecks protection.

This models explicit player inventory decisions; it does not add automatic salvage to the game. It does not deliberately assemble optimal sets or claim that its retention metric is best for every build. Tests cover stronger upgraded lower-tier copies, separate slots/sets, locked/equipped/Ancient protection, unchanged input, real salvage returns and independent equipment/currency reconstruction through Stage 4,000. The CLI fingerprints the inventory helper along with its other audit sources.

## Earned full-campaign results with managed inventory

From `web/`:

```text
node scripts/earned-progression.mjs --seeds 20 --target 10000 --max-battles 20000 --inventory keep-best-three --output ../.release-evidence/earned-full-campaign-managed.json
```

All twenty spread-seed routes cleared all 10,000 stages from fresh saves, in 10,016–10,028 battle attempts. They retained 16–24 actual losses and 0–4 replays, completed 16–20 earned Workshop orders, and finished with 45 items in the existing 120-slot inventory. The original three dinosaurs reached 100% natural Growth and awakened using earned Essence. Naturally dropped mutant-set equipment and its bonuses were available through the real equipment actions. No Prime Growth, replacement recruits, imported funds, mutations or premium boost was supplied. All tracked resource ledgers and action-input hashes passed.

This is an earned route through the current private candidate, including its naturally earned systems, not a guarantee for every pack or player choice. It supports leaving existing power caps alone. Final Bones balances were approximately 136.15 billion: these three-member routes do not establish that later collection costs or the wider economy are well balanced. Reward/sink pacing deserves separate review rather than assuming a damage increase is needed.

The earlier keep-all failures are still valid records of that policy. Managed inventory did not change live capacity, drop rates, enemy stats or salvage rules; it removed a self-imposed hoarding boundary through existing player actions. The source-bound report and exact-commit CI are recorded in the private candidate evidence; no public release is authorized by these results.

## Timing interpretation

The model uses the actual current UI battle cadences: 940 ms per round by default, or `--round-ms 450` / `240`. It advances one simulated clock during fights, serial crafting waits and required gathering waits. Gathering claims use the existing one-worker rules, partial cycles, skill/mastery gains and eight-hour cap. Switching activities settles the previous worker's real production; no second worker or invented materials are added.

The prepared twenty-seed runs at 940 ms measured 68.90–121.63 **simulated** minutes, including 21.78–70.64 minutes of explicit gathering waits. This is not observed human completion time. It omits decisions, clicking, loading/rendering delays, pauses and other activities; alternative preparation/order choices can also change it. Do not turn these durations into a daily progression promise or universal grind-time claim.

## Remaining balance work

- Continue comparing earned policies at early/middle Guardian transitions and retain all failed/stalled paths; inventory-policy changes must not be mistaken for combat rebalancing.
- Investigate legal Support recruitment, deliberate set preparation and Workshop choices before attributing a stall to Growth limits.
- Compare resource sinks across a broader collection, offspring and later Prime progression; a three-member campaign policy does not measure those costs.
- Assess preparation guidance from real player feedback separately from this engine model.

Current evidence continues to support preserving the existing 100% natural plus up to 100% Prime Growth cap. The older full campaign sweep remains separate combat-feasibility evidence; the new earned full-campaign results apply only to the stated strategy and sampled seeds, not every possible route or observed human progression time. All public-release holds, reviewed-note checks and save-API ordering remain in force.
