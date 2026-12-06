# Ascent candidate screening

This screens the completed12000-fight grid, not new fights or selected live values. Each cell contains three earned campaigns × four attainable pack policies × ten combat seeds. Retain all cells and losses in the underlying report.

Diagnostic window: every campaign/policy sample wins at least9/10; all fights last5–20rounds; at least108/120 fights expose a correctly warned signature; no timeouts. These are exploration filters, not evidence of player enjoyment.

| Family | Eligible cells | Candidate Health / Attack factors |
|---|---:|---|
| frontier-crown-of-ash | 9 | 32 / 50, 64 / 50, 96 / 50, 32 / 100, 64 / 100, 96 / 100, 32 / 200, 64 / 200, 32 / 400 |
| frontier-prime-growth | 10 | 64 / 50, 96 / 50, 128 / 50, 64 / 100, 96 / 100, 128 / 100, 64 / 200, 96 / 200, 128 / 200, 64 / 400 |
| frontier-setbound | 5 | 32 / 50, 64 / 50, 32 / 100, 64 / 100, 32 / 200 |
| frontier-hybrid-echo | 5 | 32 / 50, 64 / 50, 32 / 100, 64 / 100, 32 / 200 |
| frontier-prime-territory | 11 | 64 / 50, 96 / 50, 128 / 50, 64 / 100, 96 / 100, 128 / 100, 64 / 200, 96 / 200, 128 / 200, 64 / 400, 96 / 400 |

A family with no eligible cells needs targeted tuning; do not substitute an easier family or silently weaken the screen. Eligible cells are candidates for readable prototype playtests, not a three-rank progression ladder. Rank selection also needs differentiated mechanics, final costs/rewards and save/transaction implementation.

Role-grid totals: baseline2081/3000, Striker2083/3000, Support2089/3000, Hunter2112/3000. Zero timeouts. These broad-grid totals do not define live win rates or prove a universally best role.

## Differentiated ladder earned-party probe

Source 93b7415ef466c12f9472d06faaf40aa108a9acd7; local receipt `rank-ladder-earned.json`. Three earned campaigns, four actual roster policies (baseline, Striker, paid Support, paid Hunter), five families, three ranks and ten shared combat seeds produced 1,800 fights. The same legal recruitment/training and conservative equipment transfers as the earlier role study were used; the campaign save and item inventory were not granted stats or rewards.

All 600 fights per rank won, all exposed at least one correctly warned signature, and none timed out. Initiate lasted 5–10 rounds; Veteran and Apex 6–10. Mean remaining party Health was 94.88% / 79.81% / 78.32%; minima 87.72% / 62.03% / 59.49%. All fights retained three survivors. These samples do not establish a population win rate or fun.

Conclusion: the prototype is attainable within existing progression, with clear extra pressure from introducing mutations. Veteran-to-Apex differentiation is weak in these samples despite the faster signature period. Do not freeze these as final live values. Next calibration should isolate increased Apex attack pressure while retaining the same signature targeting, warning lead and earned-party preparation; compare per-family results and keep losses. Raising the global growth cap is unsupported by this evidence.

## Apex pressure selection for the next prototype

The follow-up `apex-pressure-earned.json` contains 3,000 fights: the same three earned-campaign policies, four roster options and five families, ten combat seeds, and absolute attack factors 100/150/200/300/400. Within this sweep, each factor used the same prepared save and combat seeds. Wins were 600/600 at 100–300 and 552/600 at 400; no timeouts. Mean remaining Health was 78.51/71.73/64.94/51.45/35.85%. This sweep's generated campaigns are not asserted byte-identical to the earlier run; compare factors within this receipt.

Select 300 for the next research prototype, keeping Initiate50 and Veteran100, unchanged Health and signature targets. At300 every family won120/120 with a warned signature in every fight. Mean remaining Health: Crown59.29%, Maw53.60%, Setbound33.11%, Hybrid54.96%, Territory56.28%. Setbound minimum15.52% is the tightest sample and needs explicit readability/recovery review. All three companions survived487/600 fights. These are sample outcomes, not promised win rates or final release approval. The final ladder still requires representative UI playtests, full checkpoint/claim integration and broader preparation coverage.
