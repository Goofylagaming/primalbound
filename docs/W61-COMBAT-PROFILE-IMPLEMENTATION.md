# W61.2 continuation — combat-build analysis foundation

Development only. W61.1 is the separately verified gear/party activation release. These functions are not connected to a player-facing screen yet and must not be announced as a live feature.

## Implemented

`inspectCombatBuild` reads a valid save and optional formation through the existing `createBattle` constructor. It returns actual starting Attack/Health, abilities, roles, behaviours, formation effects and equipment-set/synergy descriptions. `compareCombatBuilds` compares two already validated setups without applying either.

This deliberately avoids an invented combat-power formula. Starting Attack is not expected damage, and the output is not a win prediction. Conditional abilities, critical hits, incoming-damage mitigation and temporary Rift/expedition effects are not flattened into a misleading score. Frozen run snapshots remain separate from current campaign setups.

No new state, migration, RNG roll, reward, spending, combat balancing, automatic activation or deployment is introduced. Existing release notes remain unchanged because no player-facing behaviour changes until the UI integration is complete.

## Next implementation boundary

Wire the read-only before/after profile into the existing reviewed Buildcraft screen, show conditional effects separately, preserve the small startup bundle, and add desktop/mobile acceptance for the displayed values. Only then update player notes, stamp the changed assets and release the verified W61.2 batch through the same path as W61.1. No extra owner approval checkpoint is required to continue the requested roadmap.
