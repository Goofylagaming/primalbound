# SC02 / SC03 — in-game reference and companion milestone planning

Private development batch based on SC01 / World M36.7. Not a published release.

## Player-facing changes in this candidate

- Open the Explorer Journal, choose the Field Guide, then use Web / World Creature Reference while playing World. Search species, IDs, diet, roles or Web ability descriptions; filter to reviewed Field Guide mappings.
- The 49-entry base Web snapshot has 21 explicit World Field Guide identity links. The remaining entries are labelled unmapped reference material, not new playable creatures. A mapping neither discovers nor recruits a species and never replaces a model or active ability.
- Mapped species cards show the Web ID and distinguish Web reference text from World gameplay. Existing metadata differences, including the Gallimimus diet labels, remain visible instead of silently changing either game.
- Open Companion Milestone Planner from the Field Guide or the physical Growth & Prime Focus. Select an owned companion to see the next existing World milestone, its additional milestone bonuses, exact remaining earned XP and single-route activity estimates.
- From the physical Focus, review one Bones order to reach that next milestone. The review uses the existing growth price and transaction, discloses the reset of partial training XP, and requires explicit confirmation. Insufficient funds, stale reviews, remote use and failed saves retain their existing safeguards.
- The planner does not change your active party, automate combat or awaken Prime. Prime remains a separate reviewed action. Training Grounds remain practice with no retained rewards.

## Scope and safety

SC02 uses `scripts/shared_core/world_catalog_bridge.gd`, not inferred string matching. Its audited table maps the existing 21 `FieldGuideCatalog` IDs to the pinned SC01 Web IDs. Unknown, duplicate, incomplete or wrong-species mappings fail closed. Roles, diet references and ability descriptions are not balance imports.

SC03 reads `GrowthCatalog` thresholds, bonuses and live event amounts. Estimates list combat, guardians, mutant guardians and returned Lodge crew; the `training` catalogue event is deliberately excluded because the current Training Grounds are an isolated sandbox. Counts are alternatives, rounded up independently, not required cumulative objectives.

No new progression schema, currencies, persistent plan state, account link or Web save import is introduced. Campaign schema 330 and the checksummed M36 profile envelopes remain unchanged. Purchases delegate to `GrowthWorld.growth_action`, including token freshness and rollback on save failure; there is no new XP/reward award path.

`M36HUD` inherits the new additive `world_hud.gd` layer, which still inherits M35HUD. Existing Field Guide, growth, accessibility, controls, account/recovery and older service implementations remain in place. This is reachable in the actual M36 World game, including the native Windows launcher's Play World path, not only the SC01 Godot launcher preview.

## Verification commands

```sh
node tools/shared_core.mjs check --verify-source
node --test tests/shared_core.test.mjs
python tools/shared_world_verify.py --godot <PINNED_GODOT_CONSOLE_EXE>
python scripts/verify_m36_7.py --godot <PINNED_GODOT_CONSOLE_EXE>
# After the existing official packaging prerequisites and source verification:
python tools/shared_world_verify.py --packaged --godot build/PrimalboundWorld.exe
```

The targeted runner imports the full project, loads the real M36 World/HUD, exercises mapping/search/plan behavior and the actual growth transaction, simulates a rejected save through a fixture subclass, writes through M36Save, and reloads two separate profiles in a second engine process. Its profile environment is isolated under `build/`; packaged tests run away from the source project's working directory. A partial success marker, timeout, script error or nonzero exit fails verification.

The separate **Primalbound World SC02-SC03 Candidate** workflow also runs the unchanged full inherited source and Windows suites, the compiled launcher tests and exact-commit package finalization. It uses pinned engine/template hashes and existing model vendors. It has read-only repository permission, no publisher, no merge step and no announcement step. Only private, two-day verification/candidate artifacts are retained.

Tests are release gates, not a declaration that they have passed. Consult the exact commit's CI results. No rendered screenshot is claimed unless `--capture` has actually succeeded with a graphical renderer and the image has been reviewed.

## Manual playtest / remaining public-release gates

Open Journal -> Creatures/Field Guide -> Web / World reference. Search `kentro`, `DEATH ROLL`, `galli` and an unknown phrase. Toggle mapped-only, open a mapped research page, then leave the panel with Back and Escape. Confirm discovery/ownership and combat abilities do not change.

At 1280x720 and a smaller window, inspect the planner for active, reserve, Prime-eligible and fully grown companions. Review and cancel a next-milestone order; confirm once; repeat the old confirmation; move away from the Focus; test low Bones and a save failure. Verify growth/XP/Bones after restart and switch to a second local profile. Confirm Training Grounds still retain no XP/rewards.

Before public release, inspect the rendered layouts, require all source and packaged gates for the exact commit, assign the next release number and write that exact release's combined README notes, then use the existing verified publisher/cadence. This candidate remains version 0.36.7 until a release batch is approved; do not promote its artifact as a new stable update.

Rollback: revert the SC02/03 commit (including the single M36HUD inheritance change). No schema migration exists. Any legitimate Bones purchase uses the pre-existing World growth data and remains valid on M36.7; do not roll back player saves merely to roll back UI code.
