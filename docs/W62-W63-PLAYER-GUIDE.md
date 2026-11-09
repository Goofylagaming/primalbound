# W62 Automation 2.0 + W63.1 Boss Tactics

This batch extends W61.2; Web save format remains 30. World/Desktop stays separate.

## W62 — profiles, limits and reliable continuation

Open **Expedition → Journey settings → Auto Journey 2.0**.

Choose a profile and read its preview, then select **Apply Journey profile**. Merely selecting a profile changes nothing. Applying one changes only the documented safety rules: it does not start a fight, turn on Auto Advance, move companions/equipment, spend Bones, change the target stage, or enable paid Growth.

| Profile | Mode | Power margin | Health stop | Stamina stop | Gear storage | Fight limit | Stops before bosses / tiers |
|---|---|---:|---:|---:|---:|---:|---|
| Safe | Cautious | 25% | 60% | 20 | 90% | 10 | Both |
| Balanced | Cautious | 10% | 30% | 10 | 90% | 20 | Tiers |
| Aggressive | Continuous | Off | Off | Off | 90% | 50 | Neither |
| Boss checkpoint | Continuous | Off | 30% | 10 | 90% | 20 | Both |
| Short session | Cautious | Normal cautious gate | 30% | 10 | 90% | 5 | Tiers |
| Gear care | Cautious | 15% | 50% | 20 | 75% | 10 | Tiers |

A custom edit is shown as **Custom** when it no longer matches a profile. The optional target stage is independent of profile matching.

**Stop after clearing stage** is an inclusive global stage from 1–10,000: target 250 allows the target fight but does not automatically enter 251. Zero disables it. Manually starting another battle is explicit player action; a prepared Offline Journey cannot begin beyond an already-cleared target.

**Maximum fights per Journey** includes the fight you start manually. A limit of five means no sixth automatic battle. The live counter belongs to that battle chain, not your permanent save; a new manual start begins a new chain. Offline runs start their own counter and retain the existing 20-fight/time ceiling. Zero removes only this additional limit.

**Required power margin** is strict: with a 25% margin, Pack Power must be greater than 1.25 times the next threat. It also applies to Continuous mode when nonzero. It is not a win prediction. Cautious with zero still requires Pack Power above threat; Continuous with zero has no power gate.

Health and stamina stops are inclusive: at or below the chosen value stops continuation. Health checks the surviving pack after a victory; this is not automatic healing. Campaign battles do not spend stamina, so the stamina rule preserves a chosen reserve for other activities. Gear storage thresholds count newly awarded drops, and zero uses the previous 90% default. No automatic salvage or item deletion is introduced.

The result screen explains why progression stopped. Before a delayed automatic fight launches, the game rechecks current Auto Advance settings, target, limit, Health, stamina, storage, power, frontier and crew. Cancelling or replacing the battle during loading cannot resurrect it. Manual battles also require prepared offline work to be resolved or cancelled first.

**Saved Journey setup** continues using the existing single Journey loadout. It now includes the optional limits. Old loadouts remain valid and clear newer limits they never recorded. Applying one is blocked for prepared Offline Journeys or affected frozen assignments. Equipment-only and combined Battlecraft gear builds are separate systems and are unchanged.

**Offline Journey** uses the same post-victory decisions and provides the actual stop reason after settlement. Existing prepared runs without new limits keep the legacy fingerprint. Prepared rules are locked in the UI; changing combat-relevant data elsewhere still causes the existing fingerprint check to reject settlement rather than silently using different terms. Cancelling does not award fights. A settled run cannot be claimed again.

**Auto Equip and paid Auto Growth** remain separate opt-ins under the expandable automation section. Profiles do not modify them. There are no new automatic purchases, potions, salvage rules, repeat-farming rewards or Rift automation in this batch.

## W63.1 — boss tactics and phase tracking

Select an Elite or boss on **Expedition → Route & encounter**, then open **Boss tactics & phase plan**. It shows the signature schedule, the existing phase thresholds, preparation advice and applicable Bleed/Poison affinity multipliers.

During a boss battle the same briefing includes the current phase and rounds until the next scheduled signature. A countdown is not a guaranteed hit: stun or defeating the enemy can prevent the strike. The phase helper is shared with the combat engine, with regression coverage at exact boundaries; this release does not rebalance attacks or create new boss encounters.

Ordinary boss enrage begins at or below 40% enemy Health. Apex bosses enter Ascended at or below 60%, then Enraged at or below 25%. The displayed attack multipliers precede mitigation and other encounter effects. A boss killed before a transition retains its last actual phase; finished fights have no upcoming strike.

Campaign practice remains free. Viewing a briefing starts no fight and changes no save.

## Scope still outstanding

W63.1 is the first boss-focused release, not completion of all proposed Bosses 2.0 content. New boss encounters/modifiers, W64 forge work, W65 difficulty modes and W66–W100 remain subsequent milestones. This guide ships in the code batch; publication into the separate full wiki must be independently verified.
