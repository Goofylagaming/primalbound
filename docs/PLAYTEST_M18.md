# Primalbound World M18 — Workshop Orders

M18 turns crafting into a physical settlement process. All M17 Magic, M16 Ranged, Melee combat, all 200 maps, homesteads, strongholds, caravans, raids, mounts, companions and progression remain.

## Physical Workshop job board

Every town Outfitter now has a visible Workbench and work-order board. Walk to the Outfitter, choose a recipe and press Craft to submit a timed Workshop job instead of receiving the crafted result instantly. The board shows the local Workbench level, active orders, waiting orders and completed items.

Buying finished gear or ammunition with expedition coins remains instant. Crafting is the timed production path.

## Material reservation

A job is accepted only if every required material is available. Its recipe materials are removed/reserved immediately using the existing priority: local homestead stockpile, then carried material pack, plus local Arcanist components where required. The global town bank is never consumed automatically.

## Workbench upgrades

Level 1: one active job, three queued orders, x1.00 speed.
Level 2: one active job, six queued orders, x1.35 speed.
Level 3: two simultaneous active jobs, ten queued orders, x1.75 speed.

Workbench upgrades use local crafting materials plus expedition coins. Workshop progression is independent for every homestead/map. Jobs progress only during active play; there is no offline crafting.

## Safe collection tray

Finished jobs move into the local Workbench collection tray. Crafted gear waits if the gear bag is full, ammunition waits if the matching stack is full, and Field Dressings wait if the material pack is full. Results are never silently deleted.

## Supported crafting

The queue supports Melee weapons and armour, Ranged weapons, Ranged ammunition, Magic weapons/focuses/caster armour, and Field Dressings. Existing internal instant-craft primitives remain for migration and regression compatibility, but player-facing Craft buttons use Work Orders.

## Companion summon / dismiss

M18 also changes live companion presence so the dinosaur no longer has to sit on top of the explorer while you are trying to click the world.

- **G** summons or dismisses the active companion.
- **X Recall** still works and will also summon a dismissed companion in Passive mode.
- A dismissed companion is invisible, non-colliding and cannot block clicks or movement.
- When summoned, the companion appears roughly three metres off the explorer rather than directly on top of them.
- Normal following uses a wider behind/right formation.
- Reloading M18 starts with the companion dismissed. Summon it when you actually want it travelling with you.
- Mount interaction remains available after summoning; use **F** beside the companion as before.

## Save migration

M18 saves to %APPDATA%/PrimalboundWorldPrototype/m18_progress.json plus .bak. Esc → Import M17 progress validates and copies the complete M17 checkpoint and gives every homestead an independent Level 1 empty Workshop. M17 remains untouched.

## Next milestone

M19 — Explorer Field Guide / Creature Codex will use stable species IDs shared with Web and track discovery, ownership, best companion growth/level, diet/role/abilities, hybrid status and field-research progress from sightings, fights, tracks, nests, recruitment, hatching and mutant encounters.

## Verification

M18 adds Workshop queue and fresh-process persistence suites before every retained M17-and-older suite. Release verification repeats the complete stack from the exported Windows executable, including all-200-map generation/navigation.