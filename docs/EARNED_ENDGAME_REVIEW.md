# Earned endgame review — private W42 batch research

This original study changes audit tools and private validation coverage, with no balance or save-format change. The derived preparation guide is now included in the single held W42 batch; its player-facing changes and combined release notes are documented separately in FRONTIER_PREPARATION.md and WEB_INTERFACE_REDESIGN.md.

## What this audit measures

The earlier synthetic combat report supplied loadouts and unlocks. This audit instead continues the generated campaign runner's actual in-memory state after 10,000 cleared stages. Starter grants, campaign rewards, gear drops, salvage, crafting, natural Growth, Prime awakening and talents come from actual actions. No player save is imported, changed or exported.

Three policies branch from each identical earned campaign state:

- Natural: no Prime Growth purchases; stops explicitly when the Frontier requires 125%.
- Proof-only: buy exactly +25% Prime Growth for one existing Prime, equip three retained set pieces, forge and train Veilstalker, earn research through surveys, gather missing supplies, and finish/extract the five-node Prime Territory Ancient Trail.
- Maximum: buy the existing +100% Prime Growth for each of the original three companions as Trial caps unlock, then earn the same remaining proofs.

Every Bones, Essence, Shard, Herb and Stone change balances against actual action results. DNA comes from defeated campaign guardians and the existing recovery action where needed. The hybrid costs are paid; it starts at natural Growth 1 and is trained through the actual 99 purchases. Research Insight comes from completed/extracted operations, with Ancient Studies I/II costing the actual 8 + 18 Insight. Operation nodes use frozen loadout snapshots and real battles; proof is credited only by full extraction. Stamina regenerates through simulated elapsed time.

Canonical operation generation includes generated gear identities, so exact survey routes may vary despite a fixed combat seed. This is a specific starter-team policy and simulated cadence, not an optimal-player strategy, a completion-time estimate or proof about every possible pack.

## Evidence and findings

The first 20-run study cleared all campaigns and all Trial fights. Four generated teams reached the final route proof with zero Herbs; they stopped at the real material requirement, not a combat defeat. Those failures were retained. The follow-up audit gathers missing materials with the existing one-worker system, including real partial cycles and waits, instead of granting them.

The final 20-run matrix and focused regression receipt are stored under `.release-evidence/earned-endgame/`. All 20 earned campaigns cleared stage 10,000. Each policy cleared all five Trials in every run (300 Trial wins total). Natural teams cleared the first Frontier hunt and correctly stopped at the required 125% gate. Proof-only and maximum teams each cleared all five hunts in all 20 runs (200 further Frontier wins), using 7–9 surveys per continuation to earn the research. The focused integration/regression suite passed 9/9, including an actual zero-Herbs campaign seed that must gather before dispatch. Partial and stopped exploratory runs are retained rather than counted as full clears.

Every one of the 520 recorded Trial/Frontier fights ended in one round with 100% pack Health. This exposes a challenge-calibration problem for earned, upgraded campaign teams; it is not evidence that they need more power. It also means this report cannot establish that telegraphs are interesting or properly encountered during ordinary endgame play. Optional challenge tiers need a separate study that requires several real combat rounds and observes their mechanics.

The current costs are 308,000 Bones for +25% Prime Growth on one companion and 4,933,500 for +100% on all three original companions. Veilstalker forging costs 360,000 Bones, 35 Shards and 8 Chimera DNA; its natural Growth from 1 to 100 costs another 544,500 Bones. The audit pays all costs from earned balances. These costs are separate from campaign preparation, and the displayed Prime Growth comparison does not hide hybrid costs.

The results do not support increasing natural Growth above 100% or total Growth above the existing 200%. A required proof threshold is different from needing extra damage to win. Further difficulty work should test earned teams rather than relying solely on prepared starter equipment.

## Next roadmap proposals

The subsequent [earned challenge calibration](PRIME_ASCENT_CALIBRATION.md) studies 100,000 prototype fights across paid 125–200% preparations. Equipment preparation matters substantially more than the current innate-stat-only Prime Growth bonus. It selects no live difficulty values and prioritises actionable preparation guidance next.

1. **A guided Frontier preparation path.** Derive a checklist from actual Trial clears, selected Prime Growth, complete equipped sets, hybrid ownership/deployment, research and extracted route proof. Link each missing requirement to the correct screen, current costs and exact resource sources. Reuse existing state; never mark prerequisites complete from guide clicks. This addresses discoverability without inflating power or resetting progress.
2. **Optional Prime Ascent challenge tiers.** After the existing Frontier, prototype a separate ladder against genuinely earned 125–200% teams. Compare victory rate, rounds, surviving companions and telegraph exposure at each tier before choosing multipliers. Use the existing cap and make mechanics/formation matter. Keep existing Trial and Frontier clears intact; do not silently turn current progress into an unfinished higher rank.
3. **Endgame economy review.** Measure earned balances and actual sinks before introducing more rewards or costs. The campaign audit accumulates very large balances; higher Growth alone is unlikely to create meaningful economic decisions. Any new sink needs its own acquisition and affordability study.

The derived preparation guide is now implemented in the private W42 batch (FRONTIER_PREPARATION.md). Optional Ascent and economy changes remain proposals, not delivered gameplay. No live balance change, W42 cutover, HerbyBot announcement, Desktop publication or Notion update is part of this audit.

## Reproduce

From `web/`:

```text
node scripts/earned-endgame.mjs --seeds 20 --output ../.release-evidence/earned-endgame/report.json
node --test tests/earned-endgame.test.mjs tests/earned-progression.test.mjs
```

The CLI records the gameplay tree, current source digest and audit digest. It writes reports only, not generated saves. `--target` and `--max-battles` permit explicitly incomplete exploratory runs; such reports remain visibly incomplete. The legacy campaign CLI keeps its report shape and still excludes generated save state.
