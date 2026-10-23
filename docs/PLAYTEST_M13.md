# Primalbound World M13 — Frontier Exchange

Extract the Windows ZIP into a new folder and run PrimalboundWorld.exe.
The top-left title says PRIMALBOUND / M13. Offline Windows x86-64 prototype.
All M12 controls, 200 independent homesteads, mounts, WASD, combat, loot and equipment remain.

## Caravans connect separate homesteads

Develop at least two map-local homesteads. A route source and destination each need a
Hearth House and Storehouse. Local reputation unlocks outgoing route slots: Lv.2 / 3 / 4 /
5 supports one / two / three / four routes from that settlement, with a 24-route network cap.

At B > Caravans choose a destination, cargo type and shipment size (1–100). A recurring
route waits 15 seconds to load. The shipment is then removed from the SOURCE stockpile and
travels for active-play time based on tier and biome distance. It is not teleported instantly.
If destination storage is full, the caravan waits there with its cargo intact until room exists.
Routes can be paused. An in-transit route cannot be deleted, preventing cargo loss.

Raw materials arrive in the destination's LOCAL stockpile. Trade Crates are consumed on
arrival and award settlement reputation plus expedition coins. Workers and caravans continue
only while the game simulation is active; pausing or closing still stops progress.

## Reputation and specialist production

Building a local structure grants +10 reputation, upgrading +15 and recruiting +5. Successful
shipments add more. Existing M12 settlement investment becomes starting reputation on import.

Reputation levels: Lv.1 at 0, Lv.2 at 25, Lv.3 at 75, Lv.4 at 175 and Lv.5 at 350.
Lv.2 unlocks the first specialist slot, Lv.3 the second and Lv.4 the third.

At B > Specialists assign recruited residents who are not gathering:
- Carpenter: 3 Mosswood + 2 Mosswood Fibre -> 1 Trade Crate every 60 active seconds.
- Smith: 3 Flint + 2 Ash Ore -> 1 Trade Crate every 60 active seconds.
- Herbalist: 3 Mosswood Fibre + 2 River Reed -> 1 Trade Crate every 60 active seconds.

Recipes use that map's LOCAL stock. This makes regional resources and caravans matter: an
inland homestead can import Reed for an herbalist, or move Ash Ore to a specialist frontier.
Trade Crates have separate local capacity based on Storehouse levels and are not backpack gear.

M13 also fixes River Reed as a fully supported local settlement stock item for saves, transfers
and caravan cargo; M12 could generate it regionally but its older village-storage list did not
cover every later use cleanly.

## Regional settlement identity

Homesteads now receive a visible regional identity over the shared placeholder building set:
Greenward, Reedwater, Emberstone, Frostglass, Relicward or Sunwood. Regional banners and trim
change by biome family and the in-world settlement sign shows local reputation and defence.
This is the first art pass; later milestones can replace shared building geometry with fully
unique biome architecture without changing settlement save structure.

## Defence groundwork

B > Specialists also shows regional threat and defence. Defence has three local levels and
uses LOCAL materials plus Trade Crates. Each level adds visible fortification dressing and
raises the settlement defence score from residents, building investment and fortifications.

Active raid damage is deliberately NOT enabled in M13. No invisible timer deletes resources or
villagers. The score/threat/save/visual foundation is now present so raids, attackers, repair
costs and defensive specialists can be implemented as a coherent later system.

## Separate map economies are retained

Every outdoor map still has independent plots, buildings, workers, local stock, specialists,
reputation, crates and defence. Caravan routes are the explicit connection between settlements.
The player backpack and town bank remain global transport options as in M12.

## Safe M12 import

M13 writes `%APPDATA%\\PrimalboundWorldPrototype\\m13_progress.json` plus `.bak`.
Esc > Import M12 progress... asks before replacing the current M13 expedition. All M12
homesteads, buildings, residents, stock, equipment, companions, mounts, loot and campaign data
are preserved. Existing building/resident investment seeds local reputation. No routes or
specialists are invented. Original M12 bytes remain unchanged and the previous valid M13 save
is backed up. Failed writes do not mutate the running expedition.

## Verification scope

M13-specific checks cover route distance, physical cargo removal, delivery, full-destination
cargo retention, Trade Crate rewards, reputation gates, specialist recipes, River Reed local
persistence, defence upgrades, M12 migration, regional art and runtime snapshots. A separate
process reloads M13 state. All retained M12 and older suites remain required, including the
200-map expedition generation/navigation regression. Packaged Windows CI repeats every suite.
Automated tests are not a human 10,000-stage balance playthrough or Windows GPU/audio benchmark.
