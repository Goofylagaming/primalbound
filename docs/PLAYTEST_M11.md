# Primalbound World M11 — Room to Grow

Extract the Windows ZIP into a new folder and run PrimalboundWorld.exe.
The top-left title says PRIMALBOUND / M11. Offline Windows x86-64 prototype.

## Destroy or restore plots

At B > Build plots, select any of the ten plots. Destroy / clear selected plot...
asks for confirmation, then removes both its building and its world marker.
Empty plots can be cleared too. The plot still appears as CLEARED in the list;
Restore plot / free brings the marker back, ready for new construction.
Demolish building only... removes a building but keeps its plot available.

Both destructive operations refund half of all construction AND upgrade materials
to village stock. Required beds, assigned workplaces, the dependent Hearth House,
and storage capacity are protected. Reassign workers or build/upgrade replacement
housing first, and withdraw stock when needed. Confirmation and world actions
recheck the current state. Cancellation spends nothing; repeated clicks cannot
produce duplicate refunds. Work requires being on foot near the Village Board,
outside combat and transitions. Collision and navigation rebuild after a change.

## Upgrade to employ more gatherers

Select an occupied plot and choose Upgrade to level 2 or 3. Review the material
cost and capacity before purchase. Costs spend village stock, then carried
materials, then town storage, and failed upgrades spend nothing.

Home and each cottage: 2 / 4 / 6 beds at levels 1 / 2 / 3.
Each lumber camp, garden or quarry: 2 / 4 / 6 job slots.
Each storehouse: +600 / +1,200 / +1,800 stock capacity, on top of the 400 base.
A house and two cottages upgraded to level three support 18 residents.
Eighteen named people can be recruited from B > Recruit & jobs. Existing residents
are retained. Recruitment starts at 25 coins and increases by ten per resident.
Each building upgrade costs its original material recipe multiplied by the new
level (2x to level two, then 3x to level three). Building limits remain unchanged:
one house, up to two cottages and two of each workplace/storehouse, ten plots total.

Upgrade workplaces as well as housing: extra beds alone do not create job slots.
Each worker still produces the original amount every 30 seconds of active play:
logger 2 wood, forager 3 fibre, quarrier 2 flint. Upgrades allow more workers, not
faster individual cycles. Progress, assignments and stocks persist. No offline
production, wages, food or raids have been added. Full storage pauses production.

## Storage: all and custom quantities

Both the town bank and B > Stockpile provide Store All / Withdraw All / Store X /
Withdraw X on each item row. Enter a positive whole number in the shared X field.
X transfers exactly that quantity or refuses without moving anything.
All transfers as many units as the destination can hold, leaving excess at source.
Store All Materials and Withdraw All Materials at the top process every supported
material type in a fixed catalogue order until capacity is reached.

The village supports its usual construction/production materials; town storage
also accepts its existing materials such as River Reed and Amber Seal. Gear,
saddles and coins are not moved. Existing favourite gear protection is unchanged.
Transfers require the relevant nearby service and cannot run while mounted,
fighting or travelling. Invalid text, negative values and fractions are rejected.

## Smaller interface

The expedition journal starts closed. J opens/closes it; I opens the pack tab;
K opens the Bond tab. Esc closes the journal before opening pause. The status
panel and bottom toolbar are smaller. The atlas and equipment windows are scaled
to 86 percent. Service windows have bounded scrolling rather than expanding to
fit every resident. The camera starts farther out (26; maximum 38); wheel still zooms.

The companion command bar starts hidden. Left-click your companion to show the
smaller bar; click elsewhere or its close button to hide it. It is hidden behind
menus, on map changes and while mounted. A small F dismount prompt stays available
while riding. Q ability, V stance, X recall and F interaction work without selecting
the bar. F still requires approaching your companion to open saddle/ride options.

## Safe M10 import

M11 writes %APPDATA%\PrimalboundWorldPrototype\m11_progress.json and .bak.
Esc > Import M10 progress... asks before replacing the current M11 expedition.
It copies village buildings at level one, all six existing residents, assignments,
partial work, stock, campaign, loot seed/sequence, pending loot, gear, favourites,
saddles, companions, stance and cooldowns. It adds no repeatable starter-material
reward. Original M10 bytes stay unchanged; the previous valid M11 checkpoint is
backed up. A failed destination write leaves the running expedition unchanged.

## Verification and remaining limitations

The M11 suite checks upgrade costs/caps, eighteen residents, clearing/restoration,
refunds and dependency guards, all/custom transfer conservation, capacity overflow,
malformed saves, migration, real companion selection, journal keys and mouse-driven
storage/build controls. Native confirmation dialogs are tested through their button
signals. A separate process checks exact restored buildings, residents and stocks.
All earlier suites remain required; consult TEST_RESULTS.txt and CI logs for the
actual results. Windows executable tests are headless, not a Windows GPU/audio test.
Engine screenshots use staged resources/residents to demonstrate later upgrades.
The underlying models, building footprints and cosmetic villager movement remain
simple placeholders. Ten fixed plots are not freeform construction. Some accelerated
Linux test exits retain known audio-object cleanup warnings in their logs.
The live browser game, production database and main branch are not changed.
