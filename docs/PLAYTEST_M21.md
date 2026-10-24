# Primalbound World M21.1 — Expedition Lodge playtest

## Save compatibility and controls

Extract the full package and run PrimalboundLauncher.exe. PLAY CURRENT VERSION enters M21 in the same process. Optional updates retain the M20.3 hash verification and rollback behavior, and each attempt stages into a fresh directory. See PLAYTEST_M20_3.md for updater checks.

The first M21 launch imports a valid schema-202 m20_2_progress.json into m21_progress.json (schema 211). The source file remains untouched. Existing schema-210 M21 saves merge their bank and map stocks into the shared stockpile; the prior save is preserved as the backup during upgrade. An existing corrupt M21 save must recover its backup or block saving rather than silently replacing progress. The pause menu offers an explicit M20.2/M20.3 import and new M21 expedition reset.

## One shared stockpile

The town storage and each map's storehouse open the same stockpile, item balance and capacity. Depositing, withdrawing, settlement production, route deliveries, crafting and Lodge cargo all use that pool. Capacity combines the shared bank allowance with the capacity provided by every visited map's settlement storage. The carried pack remains separate. Store or withdraw at two different maps and confirm the displayed balance matches; check that migration merges old bank and map stocks without changing the source save.

## Offline homestead production

Assigned workers keep producing while the game is closed, using the normal job rates and regional yield. On the next launch, up to 24 hours of production is added to the shared stockpile across every developed homestead. Production stops when shared storage fills; no output is added beyond its capacity. To check it, assign a worker, save and close the game, then reopen and check the shared stockpile from a different map. A backwards device clock grants no offline production.

## Physical Lodge

1. Travel to Tier 1, region 0 (Mosswatch). The Expedition Board is west of the Sanctuary at (-76, 0, 48).
2. Approach and interact using the normal interaction controls. Verify the approach is clear, the shelter and staging rail are readable, and movement is unobstructed.
3. Recruit Cinder or Tide if necessary. Your active companion cannot be sent. Choose a route and one or two reserves; scroll the review to inspect final rewards and DISPATCH.
4. Check the route duration, base cargo/Bones, each bonus line and final reward. Locked routes show frontier and completion requirements in their tooltip.
5. Dispatch and watch the crew leave. Attempt another mission or a Sanctuary switch using the same crew; both must be rejected.
6. Check J while travelling: mission status remains available. Dispatch, recall and collect require returning to the Board outside combat.
7. Close and reopen the game. Missions continue by elapsed wall-clock time. A backwards device clock cannot reopen a Ready mission or award rewards twice.
8. At readiness, returned companions stage at the shelter. COLLECT delivers cargo to the shared stockpile, then pack overflow; Bones and mastery arrive once. Fill storage and pack to verify a failed collection shows required/free cargo units and leaves the entire reward untouched.
9. Recall an Away mission for no rewards. A Ready mission offers collection only.
10. Check slot thresholds at 5 and 20 collections; route mastery at 5, 15 and 30 completions. No DNA, mutant set gear, Prime Essence or Mutation Shards are awarded by M21 routes.

## Regression and evidence

Tiered melee, ranged and magic gear must remain locked through the matching tier's final stage and unlock only after that stage is cleared. Check the same gate on Armoury crafting, purchases, Workshop queueing and collection, and ammunition supply. A completed pre-update Workshop job must stay in the collection tray until its tier is clear.

Run scripts/verify_m21.py against the pinned Godot source runner, then scripts/package_m21.py, the same verification against the exported Windows executable, and package_m21.py --finalize. The verifier prepends Lodge, separate-process persistence, clock and physical UI suites to every M20.3 suite. Packaging rejects dirty source, mismatched commits, missing markers and mismatched executable hashes.

Use isolated APPDATA test profiles; never test resets against a player's real saves. Generated reports contain the exact commit, executable digest and suite logs. Human playtest observations supplement the automated navigation, storage, migration, interaction and updater checks.
