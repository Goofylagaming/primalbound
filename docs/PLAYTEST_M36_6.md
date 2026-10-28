# Primalbound World M36.6 — multi-species playtest

M36.6 makes 19 additional species appear in the existing non-boss expedition rotation. All use World-authored procedural visual profiles and do **not** include extracted The Isle PSK meshes. The user's filenames were used as a species checklist, not a source of copied model data.

## Species introduced as World wild encounters

Allosaurus, Carnotaurus, Ceratosaurus, Dilophosaurus, Herrerasaurus, Omniraptor, Austroraptor, Deinosuchus, Pteranodon, Diabloceratops, Dryosaurus, Tenontosaurus, Maiasaura, Pachycephalosaurus, Stegosaurus, Triceratops, Gallimimus, Hypsilophodon, and Beipiaosaurus.

Tyrannosaurus is already represented by the licensed, rigged M36.5 Mini Rex. Its existing animation stays intact. The other 19 use original, procedural head/body/tail/limb/plate/wing visual designs from `CreatureVisualCatalog` and `ActorVisual`. They do **not** have imported PSK skeletal animations. Pteranodon's current encounter is grounded; aerial AI remains future work.

## Playtest steps

1. Launch an M36.6 local profile and inspect the title in the launcher, profile gate and HUD. No save import or reset should be required.
2. In Mosswatch, play expedition stages 1–9: the non-boss opponents use species-specific names and smaller silhouettes. Stage 5 remains Mini Rex. Stage 10 remains its original guardian.
3. Continue later routes to encounter all 19 wild species by stage 34. Test head/horn/plate/wing visibility, foot placement, nameplate, collision, damage, player targeting, companion stagger/slow effects, and defeat.
4. Confirm each encounter keeps the original stage's HP, hit damage, first-clear/replay rewards and progression. Existing IDs remain `stage_<n>`; no new reward wallet or species inventory is created.
5. Re-open a prior M36.5 profile and save normally. Confirm Coins/Bones, items, equipment, stage progress, companions, levels, villages, facilities, fossils, jobs and preferences have not changed. Export a JSON backup before substantial playtesting.
6. Ensure both new and legacy checksummed save envelopes validate, while modified/tampered payloads are rejected. Repeat after a JSON write/read roundtrip and check history/backup rotation.
7. Pause at 1280×720 and 1600×900. Confirm Load checkpoint and keyboard-help text appear inside the scrollable pause menu without vertical letter wrapping or overlaying the gameplay. Check that Account & Save Recovery remains reachable at the bottom.
8. Verify 2026-era The Isle derived PSKs are not present in the source, public ZIP or executable.

## Provenance / limitations

- The existing Quaternius `Trex.fbx` and `Velociraptor.fbx` remain governed by the retained CC0 license in `assets/models/License.txt`.
- The 19 new wildlife silhouettes use already authored, original Godot meshes. No rights to redistribute extracted The Isle models have been established; those files are not imported.
- Creature visuals are smaller (~65% of the base World creature visual profile). The scale of the normal quest guardians remains unchanged.
- The M36.6 save change alters the checksum *calculation*, not the stored campaign schema or its original payload. Existing verified envelopes and cloud recovery checksums remain accepted.
- The previous M36.5 binary and public link must stay available if full Windows verification fails.

## Automated checks

- `--m36-6-species-test`: confirms 19 registered species, visual roles, 34 stage slots, Mini Rex/guardian separation, stage economy, collider scale and temporary-profile save checks.
- `--mini-rex-test` and `--mini-rex-world-test`: preserve the preceding M36.5 tests.
- Inherited M36.5 down through older milestone suites validate source and packaged Windows binaries using `scripts/verify_m36_6.py`.
- `scripts/package_m36_6.py` creates only verified build artifacts for the existing GitHub publisher, never raw source/PSK meshes.
