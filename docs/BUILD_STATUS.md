# Primalbound World M20 build status

Milestone: M20 / Living Bestiary

New layer over M19:
- two roaming research creatures per outdoor map;
- automatic stable-ID sightings;
- fought/defeated Codex hooks from real combat;
- dedicated research defeat path that never changes campaign stages;
- separate user://m20_progress.json with explicit M19 import.

All M19-and-older systems remain in the regression stack.

---

# Primalbound World M19 build status

Milestone: M19 / Explorer Field Guide

M19 retains the complete M18 Workshop, M17 Magic, M16 Ranged, Melee, 200-map settlement network, strongholds, raids, caravans, mounts, companion summon/dismiss and progression stack.

New systems:
- 21 shared stable species IDs;
- sparse per-species research records;
- discovered / owned / missing / mastered tracking;
- companion best level and growth records;
- explicit normal/hybrid metadata;
- physical tracks and nests on outdoor expedition maps;
- Field Guide Journal tab and full species-detail modal;
- future-ready seen/fought/defeated/recruited/hatched/mutant event hooks;
- separate user://m19_progress.json with explicit M18 import.

M19 deliberately leaves World companions without a legitimate shared Web ID unmapped rather than inventing a conflicting ID.

---

# Primalbound World M18 build status

Milestone: M18 / Workshop Orders

M18 retains the full M17 Magic, M16 Ranged, Melee, 200-map expedition, settlement, stronghold, raid, caravan, mount and companion stack.

New systems:
- local Level 1–3 Workbench state per homestead;
- reserved-material sequential work orders;
- up to 10 queued orders and two simultaneous Level 3 active jobs;
- speed scaling x1.00 / x1.35 / x1.75;
- safe completed-result tray for gear, ammunition and consumables;
- physical order board beside the Outfitter;
- player-facing craft actions routed through timed Workshop jobs while coin purchases stay immediate;
- separate user://m18_progress.json with explicit M17 import;
- runtime G summon/dismiss companion control with wider follow spacing and no collision/click blocking while dismissed.

Next milestone: M19 Explorer Field Guide / Creature Codex using stable Web species IDs and field-research progression.

---

# Primalbound World M17 build status

Milestone: **M17 / Aetherbound**

M17 builds on verified M16 Farshot Frontier and retains all Melee/Ranged combat, 200 expedition maps, local homesteads, strongholds, raids, caravans, mounts, companions and progression.

New release systems:
- 120 original ten-tier Magic equipment definitions;
- 50 original spells across Cinderweave, Glassfrost, Stormsong, Rootcraft, Riftshade and Dawnward;
- Aether resource/regeneration, Magic level and spell mastery;
- four active spell slots with projectile, AoE, ward, heal and movement casting;
- regional Magic strengths/resistances;
- visible caster weapons/focuses;
- Aether Raider settlement enemies;
- map-local Arcanist workshops and four local arcane crafting components;
- separate `user://m17_progress.json` with safe explicit M16 migration.

Queued next:
- **M18 Workshop & Crafting Queue** — physical workshop board, reserved materials, active/waiting work orders, collection and Workbench upgrades.
- **M19 Explorer Field Guide / Creature Codex** — shared stable species IDs, discovery/ownership state and richer field-research progression.

Release target: M17 Magic + separate-process persistence followed by every retained M16-and-older source suite and the same suite from the packaged Windows executable, including all-200-map generation/navigation.

---

## M15 Strongholds & Style

Current desktop milestone adds map-local walls/watchtowers/repair crews plus ten-tier melee weapons and armour. See docs/PLAYTEST_M15.md.

# Primalbound World M14 build status

Milestone: M14 / Siege & Supply

M14 builds on the verified M13 Frontier Exchange. Every outdoor map still owns an independent
homestead, stockpile, residents, reputation, specialists, defence and caravan relationships.

New release systems:
- five paid +500 local stockpile expansions per homestead;
- outfitter crafting/forging spends local village stock before the carried pack;
- real in-world settlement raids with physical regional attackers;
- assignable local Guards and automated fortification volleys;
- bounded raid losses that never delete buildings/residents/gear;
- separate `user://m14_progress.json` with explicit M13 import.

Verification target: 2,385 source assertions plus 12 fresh-process persistence suites, followed by
the same gameplay modes from the packaged Windows executable.
