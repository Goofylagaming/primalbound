# Primalbound World M14 — Siege & Supply

Extract the Windows ZIP into a new folder and run PrimalboundWorld.exe.
The top-left title says PRIMALBOUND / M14. Offline Windows x86-64 prototype.
All M13 caravans, specialists, 200 independent homesteads, mounts, WASD, equipment and loot remain.

## Buy extra village stockpile capacity

Open B > Stock at a local Homestead Board. Every settlement can buy five independent storage
expansions without consuming a building plot. Each purchase adds +500 local material capacity.
Prices are 100 / 250 / 500 / 900 / 1,500 expedition coins. These bonuses stack with Storehouses,
so a developed village can retain its preferred ten-plot layout while expanding supply capacity.
Each map tracks its own purchased storage; buying capacity in Mosswatch does not upgrade another map.

## Craft directly from the local stockpile

Outfitter crafting now counts the current map's village stockpile plus your carried pack. Recipe
materials are spent from LOCAL village stock first, then from the pack only for any remainder.
This applies to Field Dressings and the full visible equipment forge. Town-bank materials remain
protected and are never spent automatically. Crafted consumables still need pack space; equipment
still needs gear-bag space. The UI explains the active supply source at the outfitter.

## Real settlement raids

A developed homestead with a Hearth House and Storehouse accumulates raid pressure only while you
are actively near that settlement. Pressure does not advance while paused, loading or the game is
closed. B > Defence also provides Start a raid challenge now for immediate combat.

Raiders physically spawn around the village and advance toward the Homestead Board. They can be
attacked normally by the explorer and companion. Regional biome identity changes attacker names.
If an attacker reaches the board it causes a breach and reduces settlement integrity. Repel or
resolve the wave before integrity reaches zero to win.

Winning a raid grants expedition coins, local reputation and recovered Trade Crates when capacity
allows. A failed raid steals a limited amount of LOCAL raw material stock. It never deletes houses,
plots, upgrades, residents, caravans, equipment or companions.

## Guards and active fortifications

B > Defence can assign recruited residents as Guards. Guard duty replaces gathering or specialist
duty and can be removed at any time outside a raid. Defence upgrades increase guard capacity.
Guards and fortification levels increase the settlement defence score and fire automated defensive
volleys at the closest living raider every two seconds. Higher defence/guard presence also reduces
integrity damage from each breach. The existing three defence upgrade levels and their local
material/Trade Crate costs are retained from M13.

## Safe M13 import

M14 writes `%APPDATA%\\PrimalboundWorldPrototype\\m14_progress.json` plus `.bak`.
Esc > Import M13 progress... copies every M13 homestead, caravan route, specialist, reputation,
defence level, local stock, campaign record, equipment, companion and mount. Existing villages
start with zero purchased storage upgrades, zero raid history and no guards assigned; nothing is
invented or removed. The original M13 save remains unchanged and the previous valid M14 checkpoint
is backed up before replacement.

## Verification scope

M14 adds 64 Siege & Supply checks plus a fresh-process persistence suite. They cover all five
storage purchases, capacity beyond the old Storehouse ceiling, stockpile-only and mixed-source
crafting, guard/job/specialist exclusivity, raid pressure, physical attacker spawning, victory and
breach loss paths, bounded theft, M13 migration, strict save validation and backup recovery.
All M13 and older suites remain required, including all-200-map generation/navigation checks.
Packaged Windows CI repeats the full suite from the exported executable. Automated checks are not
a human balance playthrough or Windows GPU/audio benchmark.
