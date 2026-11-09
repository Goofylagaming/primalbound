# W65 — Difficulty Ladder

## Open the ladder

Open **Expedition → Difficulty Ladder**. Normal is the existing campaign: its stage, completion rewards, sweeps and Auto Journey are unchanged. There is no reset or automatic difficulty increase.

Veteran and Apex are parallel, sequential challenge tracks using the campaign encounters. Each starts at stage 1. Clear the matching stage in Normal before entering Veteran; clear it in Veteran before entering Apex. Clear each track in order. Returning players keep all Normal clears and can immediately begin Veteran stage 1; past Normal clears are not relabelled as Veteran victories.

| Track | Enemy Health | Enemy Attack | First-clear Bones / Prime |
| --- | --- | --- | --- |
| Normal | Unchanged | Unchanged | Existing campaign rules |
| Veteran | ×1.35 | ×1.20 | ×1.50 base encounter reward |
| Apex | ×1.80 | ×1.50 | ×2.50 base encounter reward |

Enemy multipliers stack with the existing encounter's boss/tier difficulty. Individual stats are rounded by the existing battle engine, and the preview shows the actual resulting numbers. Bones are rounded down; Prime is rounded up. No minimum Prime is invented where the base reward is zero.

## Review and fight

Select Veteran or Apex, use **Next Veteran/Apex stage**, or enter a previously cleared stage number. The panel shows the enemy, actual Health and Attack compared with Normal, your pack's starting stats, and the exact reward. Boss tactics retain their existing signatures and affinity information. Starting stats are not a victory prediction.

Choose **Review Veteran/Apex battle**, inspect the stage and pack, and explicitly confirm. Previewing, cancelling and changing the selected track spend nothing and do not start combat. A changed pack, gear, growth or ladder record invalidates the review. Wallet-only accrual is preserved. There is no entry cost or stamina charge.

The battle uses the current available formation and equipment. Existing battles, prepared Offline Journeys and affected mission, operation, dungeon, Ancient Hunt or Rift crews block entry. Normal fights and other activities do not silently become harder.

## Progress and rewards

A first victory advances only the selected ladder by one stage and awards the displayed Bones and Prime once. It does not advance Normal, award Normal first-clear bonuses, gear, DNA, Shards, daily/weekly battle credit or a second campaign win. The reward panel shows only the actual committed ladder receipt. Duplicate or stale claims cannot award again.

Previously cleared ladder stages are **practice replays with zero rewards**. Defeat or the 120-round limit changes neither ladder progress nor currency. There is no automatic next fight; return to the ladder and review another attempt. Auto Journey, Offline Journey and sweeps remain Normal-only.

Each ladder ends at stage 10,000. Completed stages remain available for no-reward replay. Switching to Normal returns to the existing campaign without changing its selected difficulty, equipment or save data.

## Save compatibility

Ladder progress is a small optional version-1 record within existing Web save format 30, written on the first successful clear. Old saves remain valid and start with no Veteran/Apex clears. Device export/import, compact saves and cloud backups preserve the two progress counters. Invalid or unsupported ladder records are rejected rather than silently reset and re-rewarded. Battle attempts are not persisted: reloading during a fight abandons that attempt with no cost or reward.

Ordinary cloud saving rejects a missing or regressed ladder record after a first clear, protecting it from older browser tabs. Reload the current game and cloud save before continuing. Deliberate cloud-history recovery remains available through the existing explicit, archived recovery flow; this is not an automatic merge of two campaigns.

World/Desktop saves remain separate. This guide describes W65 only, not W66 or later milestones.