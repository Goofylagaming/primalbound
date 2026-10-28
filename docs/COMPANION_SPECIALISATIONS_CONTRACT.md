# W41.5 companion role specialisations

Private candidate for the combined W41 release batch. The Future Feature Design Backlog names companion specialisations as an identity direction. The exact tradeoffs below are implementation decisions under the continuing roadmap goal; they are not frozen Notion balancing values. No roadmap page is modified by this work.

## Player rules

An owned companion with at least 25% natural Growth may freely review and confirm a matching specialisation in its existing behaviour slot. Switching replaces the current approach; it cannot stack with Bold, Watchful or Nurturing. Ordinary behaviours remain available. No new currency, talent points, base stats, Growth cap or inheritance is introduced.

- Sentinel: Tank, Defender or Guardian. Deal 5% less damage; take 10% less damage only in Frontline. Backline retains the outgoing tradeoff without the defensive reduction.
- Finisher: Apex, Striker, Scout, Ambusher, Brawler or Hunter. Deal 12% more damage at enemy Health of 35% or less; deal 5% less above that threshold.
- Triage specialist: Support, Debuffer or Disruptor. Multiply existing healing by 1.15 below half target Health and by 0.90 otherwise. Retain normal lowest-percentage living target selection. Do not grant a heal, revive or extra action.

All twelve current species roles map to exactly one family. Existing battle/preparation and held assignment guards apply to review and final confirmation, including stale state checks. Retired reserve individuals may change their approach but remain unavailable for assignments. Hatchlings begin with ordinary instincts independently of their parents.

## Save and combat contract

Schema 27 retains compact-envelope version 2. Behaviour codes 0-3 keep their previous meanings; append 4 Sentinel, 5 Finisher and 6 Triage, valid only in schema 27 onward. Keep each code in its own individual record. Unknown, ambiguous, under-Growth, unowned or wrong-role choices reject without replacing the original save. Validate roster and frozen operation/dungeon/Ancient parties, including after roster normalization. Preserve earlier original-device recovery copies and cloud history/downgrade protections.

Apply incoming damage modifiers in normal attacks, mutant extra hits and Ancient hazards. Apply outgoing modifiers at the current enemy-health fraction. Apply healing modifiers to the actual selected target using the engine's existing integer rounding. Add no random draws. The old independent default-combat traces must remain identical.

## Verification and limits

Focused tests cover all 172 species, thresholds, each damage path, healing/no revival, transaction guards, practice/operation snapshots, fixed enum codes, migration, separate-process clock changes and noninheritance. The real HTTP/SQLite transport case includes all three specialisations, dense Bonds, held parties and retirement, then reloads in another process. The existing longest-behaviour capacity case remains the upper bound; the cloud and startup budgets are unchanged.

The browser check uses a fresh guest campaign: nine normal cleared stages, one stage-ten defeat and 100 cleared-stage sweeps earned the Bones for natural Growth 1 to 25. Training spent 33000 Bones. Wrong-role options were disabled; cancelling retained Instinctive, confirming Finisher cost nothing, and reload retained Finisher with 182 Attack, 1170 Health and 4056 Bones. This is early-game acquisition and UI evidence, not proof of every campaign matchup or every role's full-campaign balance. Do not infer a need for higher Growth/Prime caps from this feature.

Full source/cloud tests, exact-commit build/budget checks and private CI are required before marking this candidate verified. Publication waits for the larger verified batch and release cadence; no public release or announcement is performed by these changes.
