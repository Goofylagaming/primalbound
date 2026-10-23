# Primalbound World M12 — Frontier Homesteads

Extract the Windows ZIP into a new folder and run PrimalboundWorld.exe.
The top-left title says PRIMALBOUND / M12. Offline Windows x86-64 prototype.
All M11 controls, mounts, WASD, combat, equipment, loot and companions remain.

## A separate homestead on every map

Every one of the 200 outdoor expedition maps now owns an independent homestead
record. Each map keeps its own ten plots, cleared plots, house/cottages, gathering
sites, storehouses, residents, job assignments and local stockpile. Travelling
away and back restores that map's exact settlement; building a house on one map
does not create or upgrade a house anywhere else.

Press B on any outdoor map to manage its local homestead. A Homestead Board and
build area exist near every town. The Build plots, Recruit & jobs and Stockpile
pages operate only on the current map. B > Homestead network shows every map whose
homestead has been recorded, local buildings/residents/stock/yield, and travel
buttons. Construction and management retain M11's on-foot, out-of-combat rules.

Mosswatch remains the starter settlement. New expeditions begin with its starter
stock only. Other maps begin with empty local stock and empty plots: establish them
using materials carried in your pack/town bank or gathered on that map. This is
intentional so each region is a separate expansion rather than a free copy of the
first village.

The M11 level system remains local too. Each homestead can independently upgrade
housing, workplaces and storehouses to level three; each local house/cottage can
reach six beds and each local gathering site can reach six jobs. Up to 18 local
placeholder residents can be recruited per developed map. The current prototype
reuses the resident-name roster per map; it does not yet model globally unique NPCs.

## More local resources on later maps

Every outdoor map now receives extra manual gathering nodes near its Homestead
Board, in addition to the original wilderness nodes. The number rises with tier:
3 nodes in Tiers 1–2, 4 in 3–4, 5 in 5–6, 6 in 7–8 and 7 in 9–10. Nodes draw from
Mosswood, fibre and flint plus an existing regional material where appropriate.

Marsh/coast regions use River Reed as their regional bonus. Volcanic, stone,
crystal, ice, rift, bone and ruin regions use Ash Ore. Other later regions add
Mosswood Fibre. These are existing material types, not new placeholder currencies.

Worker production also scales by the homestead's tier while keeping the same
30-second active-play work cycle:
- Tiers 1–3: 1x base output.
- Tiers 4–6: 2x base output.
- Tiers 7–9: 3x base output.
- Tier 10: 4x base output.

Each completed worker cycle on non-Mosswatch maps also produces a regional bonus:
1 unit in Tiers 1–5 and 2 units in Tiers 6–10, subject to that map's local storage
capacity. More workers therefore make higher-tier settlements materially stronger.

## A network that continues while you adventure

All established homesteads simulate their assigned workers during active gameplay,
including settlements on maps you are not currently visiting. A logger left in an
earlier biome therefore keeps contributing to that earlier biome's LOCAL stockpile
while you fight or build elsewhere. It does not silently teleport resources into
your current village.

Production remains active-play only. Pausing the game, loading, or closing the
application stops work; there is still no offline progression. A full local
stockpile pauses that settlement's output. Build/upgrade local storehouses or travel
back and transfer materials if a frontier homestead fills up.

Town bank and player pack remain global as before, so they are the intentional
transport layer between settlements. Local stock, buildings and workers are local.
This lets you choose between carrying resources to establish a new frontier base or
building local gathering infrastructure and letting that map become self-sufficient.

## Importing M11 safely

M12 writes %APPDATA%\PrimalboundWorldPrototype\m12_progress.json plus a .bak file.
Esc > Import M11 progress... asks before replacing the current M12 expedition.
Your complete M11 village is migrated specifically into Tier 1 Mosswatch (map 1),
including buildings and their levels, cleared plots, residents/jobs and village
stock. If the M11 save was made while exploring another map, that map receives its
own independent empty homestead record rather than receiving a duplicate village.

Campaign, maps, random-loot sequence and pending loot, equipment, favourites,
companions, saddles, stance and cooldowns are retained. Original M11 bytes remain
unchanged; the previous valid M12 checkpoint is backed up. Invalid migration or a
failed destination write does not mutate the running expedition.

## Expansion direction

The per-map records are deliberately the foundation for later settlement identity:
regional building appearances, biome-specific professions, trade routes/caravans,
settlement reputation, specialist recruits, production chains and local threats can
now be added without collapsing every map into one shared village state.

## Verification scope

M12 adds 93 frontier-homestead assertions. They cover all 200 IDs, independent map
state, tier-scaled production, regional bonus output, migration, validation, atomic
backup recovery, physical Homestead Boards/resources on representative early, mid
and Tier 10 maps, network UI and travel persistence. A fresh process separately
reloads per-map houses, workers, stocks and a Tier 10 active homestead.

All retained M11 and older suites are still required. The retained expedition test
generates and navigation-checks all 200 outdoor maps. Total source verification is
2,263 assertions plus ten separate-process persistence suites. Windows CI repeats
every suite from the packaged executable. These are automated regression checks,
not a full human 10,000-stage campaign playthrough or Windows GPU/audio certification.
Placeholder buildings, residents and shared map-layout families remain. Accelerated
Linux shutdowns can retain the existing audio-object cleanup warnings in logs.
The live browser game, production database and main branch are not changed.
