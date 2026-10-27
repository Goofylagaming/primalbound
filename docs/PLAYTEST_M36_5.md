# Primalbound World M36.5 — Mini Rex release playtest

This release adds one Mini Rex to the normal expedition encounter rotation: the fifth non-guardian stage within each ten-stage route (stages 5, 15, 25, ...). To try it, open Primalbound World and take the first Mosswatch route to stage 5, or play onward to the fifth encounter on your current route. Every 10th-stage guardian remains unchanged.

## In-game verification

1. Complete or replay the route leading to a selected stage and confirm the encounter opens as **Mini Rex**, with the existing CC0 animated T. rex scaled to 40% of the Alpha presentation.
2. Confirm Mini Rex walks, attacks and plays its death animation. Its hit capsule and nameplate should match its smaller size rather than the full Alpha.
3. Use the companion's stagger and hamstring effects against Mini Rex. It must retain the regular SquadEnemy combat contract, including damage and attack interrupt behaviour.
4. Complete stage 5 and verify normal stage health, damage, Coins/Bones, companion progress and expedition clear behaviour.
5. Continue to a different regular encounter and an every-10th-stage guardian. Verify both retain their old models and behaviour. Rapidly switch encounters and confirm no freed-node graphics-quality callback errors occur.
6. Reload an M36.4 local profile or backup. Verify the current campaign progress, inventory, equipment, currencies, creatures, home/crafting state, World profile separation and recovery history are unchanged. This update leaves campaign schema 330 intact.
7. Launch the game using the existing optional updater. Confirm **PLAY CURRENT VERSION** remains available until M36.5 is chosen.

## Rights and provenance

- This uses the previously bundled Quaternius CC0 1.0 `assets/models/Trex.fbx` with `assets/models/License.txt`.
- The uploaded `SK_Tyrannosaurus.psk` from the separate Hollow Valley work was **not** copied or redistributed.

## Automated coverage

- `--mini-rex-test`: direct/streamed rig, attack and death animations, Mini Rex collider, original Alpha model.
- `--mini-rex-world-test`: actual M36 World startup, isolated combat/death, combat stage completion, real stage-5 replacement, ordinary stages and guardian preservation, unchanged save schema.
- Full inherited M36.4/M36.3/M36.2 and earlier World suites run on the **source and packaged Windows executable**, never a source-only shortcut.

The standard **M36.5** private Windows CI runs `scripts/verify_m36_5.py` and `scripts/package_m36_5.py`. The established public publisher verifies commit-bound Windows/verification artifacts before updating the stable download. A failing build must leave the existing public M36.4 release untouched.
