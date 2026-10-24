# Primalbound World M20.2 playtest

Start PrimalboundWorld.exe. Use Esc > Import M20.1 progress to copy the prior checkpoint; the M20.1 file and backup are read-only to this importer. M20.2 writes m20_2_progress.json in the same profile directory. To return to M20.1, run its original build and checkpoint; do not rename a schema-202 save into the M20.1 path.

## Human checks (not claimed by automation)

- Explore forest, marsh/coast, lava/stone, ruins and bones maps. Judge whether density feels useful without crowding routes or town services.
- Identify tall River Reed stalks at water edges, dark Ash Ore, relic fragments and bone-bearing Fossil Beds. Check clarity at normal camera distance.
- Gather from a multi-node hotspot. Check the material/skill prompt and current-map discovery in J and Open full Field Guide.
- Gather common materials, Reed/Ore and Ancient Fragment; check their 30/60/180-second regrowth, then travel and reload while a node is depleted.
- Check companions can follow around gathering sites and that no old map resources remain after travel or dungeon entry/exit.
- Check the retained M20.1 contextual combat strip is compact/readable during ordinary exploration. This subjective M20.1 item remains open.

## Automated verification

verify_m20_2.py prepends focused gameplay/migration, separate-process reload and repeated 200-map placement/lifecycle suites to every M20.1/legacy regression. Run source verification, export with package_m20_2.py, run verification again with --packaged against the Windows executable, then finalize. All metadata must refer to the same clean commit and executable digest.

Resource generation edition 1 uses ExpeditionCatalog map IDs with an explicit +1 conversion for resource save keys 1-200. Settlement stock IDs are unchanged. Only depleted timestamps and resource/hotspot discoveries are saved; node positions are regenerated. Backwards clock changes cap remaining depletion at the longest regrowth window instead of granting fresh loot.

Existing town/route/homestead supplies are retained; environmental nodes avoid routes, services, town footprints and scenery. Homestead River Reed is moved to actual freshwater basin edges. Existing crafting recipes and local worker/caravan economies are retained. No new gathering skill gate or physical tool requirement is introduced.
