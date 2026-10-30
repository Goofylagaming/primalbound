# Earned Prime challenge calibration — private study

The current endgame is already beatable with the existing Growth cap. This study explores optional harder encounters against earned teams. It changes no encounter catalog, player save, reward, Growth cost or published difficulty.

## Actual preparation

Twenty generated campaigns each clear all 10,000 stages and then earn the complete Frontier path. Each resulting state is cloned into five explicitly paid preparation policies:

- Proof-125: the actual minimum-proof continuation, with one original Prime at 125% and a naturally trained Veilstalker.
- Trained-150, trained-175 and trained-200: awaken the hybrid and purchase the target Prime Growth for every active companion, retaining the same equipment.
- Equipped-200: also release equipment held by inactive companions, use the existing conservative auto-equip action and pay to upgrade each equipped item to +10. Active set bonuses remain protected by the real auto-equip rules. No new items are created.

All five currency balances reconcile with the actual actions. Each policy retains its exact owned inventory. This is not an optimal-build guarantee, and the proof team's highest Growth does not mean every member starts at 125%.

## Matrix and result

For each of five existing Frontier mechanic families, the tool explores 20 health/attack multiplier pairs on copied encounters. Ten combat seeds per pair, per team, per campaign produce **100,000 fights**. It retains every defeat and timeout, and measures rounds, surviving companions, Health, warning incidence, actual signature attacks and enemy action rounds. A warned signature is counted only if its strike occurs in the exact round predicted by the warning lead; a stale warning cannot credit a later strike.

| Earned policy | Exploratory fights | Wins across the deliberately broad grid | Candidate cells in the diagnostic window |
| --- | ---: | ---: | ---: |
| Proof-125 | 20,000 | 6,651 | 14 |
| Trained-150 | 20,000 | 6,681 | 14 |
| Trained-175 | 20,000 | 6,690 | 14 |
| Trained-200 | 20,000 | 6,698 | 14 |
| Equipped-200 | 20,000 | 16,398 | 35 |

These are prototype-grid outcomes, **not the live game's win rate**. The grid deliberately contains excessively hard settings. There were no turn-limit timeouts in this matrix; a separate regression explicitly exercises timeout and defeat handling.

The diagnostic window requires each campaign sample to have at least 90% wins, 5–20 combat rounds, and warned-signature exposure in at least 90% of fights. It is an exploration filter, not a release gate or proof of player enjoyment. Across 43 pooled settings, the equipped-200 policy wins at least 90% while proof-125 wins under 50%. Some settings fit one preparation level and not another; there is no selected universal multiplier.

For example, the Crown of Ash copy at health ×32 / attack ×50 gives proof-125 teams 200/200 wins over 7–13 rounds, with warned signatures in all 200 fights. A harder copy at health ×64 / attack ×200 defeats every sampled proof-125 and unchanged-gear trained-200 team, but the equipped-200 teams win 200/200 over 7–13 rounds. These are diagnostic examples, not proposed live values.

## Why Growth alone changes little here

The current combat formula adds flat equipment after the innate-stat Growth, gene, talent and hatchling multipliers. Prime Growth therefore boosts the innate contribution; it does not add its advertised percentage to the whole equipped unit. That is existing arithmetic, not a change made by this study.

A separate actual-action seed-1 comparison keeps equipment unchanged while purchasing the trained-200 policy. The Rex's Attack increases from 6,494,004 to 6,526,479 (about 0.50%); the Triceratops increases from 19,873,933 to 19,907,793 (about 0.17%). The unequipped hybrid gains much more proportionally, and that comparison also includes its paid Prime awakening. Do not describe these differences as a pure isolated Growth multiplier for the hybrid.

This explains why increasing the cap alone is not a useful response to geared endgame difficulty. Changing percentages to apply after equipment would be a distinct global balance proposal requiring its own specification and regression study. It is not silently included here. Preparation guidance should accurately describe the existing innate-stat bonus.

## Development direction

The private Frontier preparation guide now implements the next step: it shows the actual missing proof, relevant source/paid costs, and navigation to existing reviews. It explains equipment, Growth and hybrid requirements without spending resources, equipping items, claiming rewards or storing completion flags. See FRONTIER_PREPARATION.md for the delivered private UI and its verification.

Keep optional Ascent tiers as a later deliberate gameplay addition. Before selecting values, test formation and role sensitivity, readable warning/strike presentation, multiple mechanic families and less scripted earned loadouts. Preserve existing Trial/Frontier trophies and the 200% cap. An inflated Health bar alone is not a completed challenge design.

## Reproduce and evidence

From `web/`:

```text
node scripts/prime-ascent-calibration.mjs --campaign-seeds 20 --combat-seeds 10 --output ../.release-evidence/prime-ascent/report.json
node --test tests/prime-ascent-calibration.test.mjs tests/earned-endgame.test.mjs tests/earned-progression.test.mjs
```

The CLI records source/audit digests and the gameplay tree. Reports contain derived summaries, not generated saves. The full matrix, pooled CSV, stat-contribution probe and regression receipt are archived locally under `.release-evidence/prime-ascent/`. Earlier exploratory runs remain separate. No W42 source, public deployment, Desktop build, announcement or Notion page is changed by this study.
