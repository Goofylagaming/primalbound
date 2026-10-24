# Primalbound World M28 playtest

## Professions and field sites

- Load a valid M27/M26 profile and confirm M28 writes schema 280 to user://m28_progress.json, leaving the source save unchanged.
- Check Foraging, Woodcraft, Quarrying, Crafting and Combat retain their XP while their displayed levels stop at 50. Fossil Excavation begins at level 1 and follows the same level curve.
- Test personal mastery at 49/50, 249/250 and 999/1,000 successful actions. Confirm the Practised, Skilled and Master ranks apply the documented yield or Workshop bonus.
- Gather repeated small stacks at each mastery rank. Confirm fractional carry eventually grants the additional item and the remainder persists through save/load.
- Complete Workshop orders without collecting them and confirm they add no Crafting actions. Collect orders and confirm Crafting mastery counts once per collected order. Homestead worker output must never increase personal action counters.
- Visit Fossil Quarry, Amber Bonebed, Titan Graveyard, advanced reedbeds, Deep Ash Ore Seams and relic excavation sites. Confirm each site uses its physical model and tool, and rejects harvesting below its displayed profession requirement.
- Confirm the matching gathering tool appears during work, clears on completion/cancellation, and never has durability or repair costs.

## Homestead clock and storage

- Compare an elapsed interval shorter than eight hours with one longer than eight hours. Offline production must apply at most eight hours and stop at linked shared-stockpile capacity.
- Set the saved clock ahead, then load with the system clock behind it. Confirm time does not move backward, existing stock is not lost, and workers do not receive extra elapsed time.
- Confirm each map keeps its own plots, residents and jobs while their produced materials join the shared stockpile.

## Menus, Mosswatch and creature models

- Open Escape, then Music & Sound Settings, Mutant Set Collection and Quick Gear Guide one at a time. Each child panel must replace the pause menu; closing it must return to the pause menu with the game still paused.
- Open the Growth & Prime Focus and confirm it is inside the Mosswatch service area on a clear path, not beside wilderness combat encounters.
- Inspect a Deinosuchus, Triceratops and Prime Triceratops, Stegosaurus, Pteranodon and Deinocheirus. Confirm each has its matching body silhouette and Prime does not change the species model.
- Check combat, movement, collision, labels, damage and companion mount behavior with the new models.

## Verification and updater

- Run the M28 state/save tests, separate-process reload and clock checks, M28 UI/model checks, and all inherited M27–M20.3 suites.
- Export the Windows build, run the same tests against the packaged executable, and verify the launcher, save separation and update staging.
