# Primalbound World M33 playtest

M33 extends the verified M32 world with a species model registry, a permanent Fossil Archive collection, palaeontology research and collection displays. Existing campaign, companion, operation, facility and updater systems remain in place.

## Creature models and inspection

- Open the Field Guide and choose **Creature Model Atlas**. Inspect entries in the Field Guide species, hybrid and Mutant Guardian groups.
- Confirm Deinosuchus is crocodilian, Triceratops has a ceratopsian frill and horns, and each hybrid and Mutant Guardian has its own visible silhouette and materials.
- Select a companion in the Sanctuary roster and use **Inspect** to view its 3D model and stable species ID. Model metadata shows the preferred model or procedural fallback family.
- Growth uses bounded model scaling. Companion collision capsules and mount anchors follow the registered species profile. Missing optional imported dinosaur assets fall back to the procedural species profile; saved records continue to use stable species IDs.

## Fossil collection and research

- Visit a marked Fossil Quarry, Amber Bonebed, Titan Graveyard or Relic Excavation site and gather Ancient Fragments with the Fossil Excavation profession. Each successful gather also adds one specimen to the M33 collection for that site, map and stable dig-node identity.
- Open the Field Guide or pause menu's **Palaeontology Index** anywhere. It lists the 21 Field Guide species and shows discovered samples, researched records, visited dig regions and trophies.
- Build the physical Fossil Archive in Mosswatch. From the Archive, open the Palaeontology Index and study a species with at least three matching specimens. Research consumes two duplicates, leaves one specimen for the display, and awards no currency or combat power.
- Confirm the Archive displays recovered species models up to its current exhibit capacity. Research milestones at 3, 7, 14 and 21 studied species add visible trophies.
- Move away from the Archive. Index status stays available, while study buttons remain disabled until returning to the physical station.

## Save and regression checks

- M33 writes schema 330 to `user://m33_progress.json` and imports verified M32 progress into that new file. Existing M32 and earlier source saves remain untouched.
- Fossil counts, site records, studies and derived trophies survive a separate-process reload and a new campaign. They do not depend on wall-clock time.
- Invalid species IDs, unknown save editions, stale research reviews and over-cap specimen counts fail closed without spending specimens.
- Source and packaged Windows verification include the M33 registry, collection, save, separate-process and UI suites plus every inherited M32 and earlier suite.
