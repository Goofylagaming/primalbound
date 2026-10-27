# Primalbound World — Mini Rex prototype (not released)

## What was added
- A standalone `scenes/mini_rex_enemy.tscn` creature scene.
- It reuses World’s existing animated T. rex visual through the `alpha` role, scales the **whole ActorVisual node** to 40% of the Alpha, and inherits the current World `FrontierEnemy` combat/defeat contract rather than the quest-gated Alpha boss logic.
- The creature is **not placed** in any active world scene, added to Codex/spawn tables, or released to players.
- No change to existing save schema, progression, regular Alpha boss, or other creatures.

## Rights and asset provenance
- This prototype uses the existing `assets/models/Trex.fbx`, distributed in this repository with `assets/models/License.txt` (Quaternius CC0 1.0).
- The uploaded `SK_Tyrannosaurus.psk` was **not** copied, converted, or committed here. A PSK file alone does not convey rights to publish its model, and The Isle's EULA restricts modification and redistribution absent authorization.
- If a separately licensed PSK model is obtained later, it can be imported through Blender's PSK/PSA extension, textured/animated, exported as GLB, and substituted only after validation.

## Developer test checklist (now partly automated)
1. Open Godot 4 project on this branch, then open `scenes/mini_rex_enemy.tscn`.
2. Place the scene in a disposable copy of a World test level, set a **unique** `instance_enemy_id` for each placement, and attach the usual adventure reference in the spawn/setup path.
3. Confirm a scaled T. rex loads both with `M35AssetStreamer.enabled` true and false.
4. Confirm idle, movement, attack and death animations run; compare model orientation, feet-on-ground and collider reach against the player.
5. Confirm the old Alpha encounter is unchanged, existing saves load, and no Mini Rex appears in production levels until spawn rules are explicitly approved.
6. Run relevant `verify_m36*.py` checks and the Windows playtest publisher verification before proposing a release.

## If released later — draft patch-note candidate
- Introduced a smaller roaming Mini Rex using a licensed dinosaur model and existing combat animations.

Do not include the above candidate in player-facing release notes until a tested, placed implementation is actually shipped.
