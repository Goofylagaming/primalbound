# Primalbound World M23 playtest

## Start and migration

- Start from M22 or an earlier verified build and launch M23. Confirm the import creates `m23_progress.json` and leaves the source save unchanged.
- Confirm the new save starts with an unbuilt Level 0 Nursery and an empty egg queue. Confirm M22 party members, growth, equipment, tier gates, shared stockpile, homestead production and encounter stamina carry forward.
- Reset M23 and confirm its previous valid save is backed up without changing M22 or earlier save files.

## Physical Nursery

- Visit the Nursery beside Mosswatch Sanctuary at Tier 1 / region 0. Confirm the Nursery panel opens only at that shelter outside combat.
- Leave the shelter or travel to another region. Confirm Breed, Hatch, Favourite and Upgrade actions are unavailable there while the Journal still reports Nursery level, eggs and timers.
- Confirm the physical Nursery offers parent selection, favourites, egg details, upgrade review and pedigree for every owned creature, including hatched offspring.

## Breeding and eggs

- Use two same-diet parents at 25% growth or higher. Confirm the review shows the exact World cost of 1,400 Bones and 3 River Reed.
- Confirm mixed-diet, recovering, Away, active-party, Downed, close-relative, hybrid, low-growth, full-egg and full-roster cases are rejected without spending resources.
- Breed and confirm exactly one atomic resource change. Both parents receive a six-hour recovery. Confirm another breed or Expedition assignment using either parent is blocked during recovery.
- Confirm offspring species is one parent species, one gene comes from each parent, and an eligible mutation has a 28% total inheritance chance. Prime Resonance requires a Prime parent.
- Confirm the child ID and all egg outcomes are reserved at Breed confirmation. Save/reload and verify the identity and incubation time are unchanged. Hatch early and confirm no creature is created.
- At the saved hatch time, hatch once and confirm the reserved ID, parents, generation, genes and mutation move into the owned roster.

## Facility, lineage and Journal

- Build Fern Nests at stage 51 / Foraging 5 for 800 Bones, 30 River Reed and 15 Flint; Sheltered Incubators at stage 151 / Foraging 15 for 2,200 Bones, 80 River Reed and 45 Flint; Ancient Grove Nursery at stage 351 / Foraging 30 for 5,500 Bones, 180 River Reed and 100 Flint. Confirm each purchase is reviewed and atomic.
- Confirm Levels 0 / 1 / 2 / 3 apply 0% / 10% / 20% / 30% reduction to new eggs, and queued eggs retain their original ready time.
- Favourite up to 12 creatures and confirm a thirteenth is refused until one is removed.
- Review parents, grandparents, siblings and offspring in the pedigree. Rename a creature and confirm the lineage continues to use its stable ID.
- Confirm parent/child, siblings and grandparent/grandchild cannot breed together.
- Confirm mapped species record the existing Field Guide Hatched event when the reserved egg hatches.
- Move away from Mosswatch and confirm the Journal still shows Nursery level, egg readiness and lineage status.

## Regression

- Confirm three-member parties, individual gear, cleared-tier gear gates and ×2 / ×5 / ×10 encounter repeats still work.
- Confirm the launcher still checks and installs verified Stable updates without replacing saves.
- Run the M23 source and packaged Windows suites, including every inherited M22, M21 and earlier regression suite, before publishing.
