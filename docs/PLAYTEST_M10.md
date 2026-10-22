# Primalbound World M10 — Hearth & Harvest

Extract the Windows ZIP into a new folder and run PrimalboundWorld.exe.
The HUD says M10 / HEARTH & HARVEST. Offline Windows x86-64 prototype.
Existing WASD, click movement, F saddles/mounts, V stance, Q skill and E gear remain.

## Random enemy loot

Ordinary campaign enemies, replay kills, dungeon sentries and guardians now drop
materials plus one weighted bonus. Eligible tiers only. First-clear campaign and
dungeon rewards are preserved separately; random drops do not replace them.
A death callback can pay only once for that actual enemy instance.

Bonus probabilities (sum to 100% in each table):
- Wild enemy: 50% extra materials, 30% coin cache, 15% dressing, 5% equipment.
- Dungeon sentry: 45% extra materials, 25% coin cache, 20% dressing, 10% equipment.
- Guardian: 25% extra materials, 25% coin cache, 20% dressing, 20% equipment,
  10% Ancient Fragments.

Guaranteed materials rotate between Mosswood, Flint and Mosswood Fibre by biome;
quantities and bonus coins increase with tier, with material scaling capped.
Random equipment selects from the existing 24 items, using only sets whose
acquisition gates the explorer has earned (Scout, then Boneguard after stage 10,
then Iron Warden after stage 50). It does not roll new stat affixes or rarities.
The older guaranteed first-clear rewards keep their existing rules.

Loot is collected automatically where there is room. Full material packs and
wallets retain remaining rewards in a saved waiting-loot stash. Press L to see
odds, recent drops and Collect waiting loot. Normal gear overflow still uses
E > Collect stored rewards; even its extreme 10,000-item mail limit now has an
additional saved overflow safeguard. Items are never sold automatically.

The random seed and roll count are saved. Loading the same checkpoint and repeating
the same next kill does not reroll that reward. This is an offline game, not a
cheat-resistant online economy; manually editing save files is not prevented.

## Build a starter village

Press B > Travel to Mosswatch, then B > Walk to Village Board. The board is south
of Tier 1 Mosswatch. On foot within 4.5 metres of the board, select a plot and a
building, review the material cost, then Build. Ten marked plots are available.
Your Hearth House must be built first. This is plot-based complete-building
construction, not arbitrary wall/floor placement or a full building editor.

A new M10 expedition and an M9 import start with 32 wood, 24 fibre and 20 flint
in village stock. This starter kit is part of the save, not a repeatable claim.
It is enough for the first home and a Lumber Camp. Costs use village stock first,
then your carried materials, then shared town storage. Failed builds spend nothing.

Hearth House: 12 wood + 8 fibre + 6 flint; one personal home and two resident beds.
You can physically enter through its doorway and use the resting point to heal.
Settler Cottage: 20 wood + 12 fibre + 8 flint; two extra beds, maximum two cottages.
Lumber Camp: 8 wood + 4 fibre + 6 flint; two logger jobs.
Forager Garden: 8 wood + 6 fibre + 4 flint; two forager jobs.
Quarry Camp: 12 wood + 4 fibre + 8 flint; two quarrier jobs.
Storehouse: 18 wood + 6 fibre + 12 flint; +600 stock capacity (400 base).
Gathering sites and storehouses have a maximum of two of each.

A completed build rebuilds both its collision and navigation, then returns the
explorer to a safe spot by the board. House roofs cut away near the explorer.
Demolition asks for confirmation and returns half the materials to village stock.
It refuses to remove required beds, an assigned workplace, a needed storehouse,
or a Hearth House that other buildings or recruited residents still depend on.
No construction or management is allowed while mounted, fighting or travelling.

## Recruit villagers to gather for you

At B > Recruit & jobs, choose from six named residents. The first costs 25 coins;
later residents cost 35, 45, 55, 65 and 75. Each needs a free bed. Select Logger,
Forager or Quarrier once the matching building has an available job slot.

Every 30 seconds of active simulation, each logger produces 2 Mosswood, each
forager 3 Mosswood Fibre, and each quarrier 2 Flint. Output enters shared village
stock, not your backpack. Buildings can spend that stock directly. B > Stockpile
also lets you withdraw 1 or 10 units or deposit 10 carried units.

Workers continue on all maps, including while you fight elsewhere. Pausing,
loading and closing the game stop work: NO offline production in this version.
Full stock pauses production without banking an unlimited backlog. Changing jobs
resets that worker's unfinished cycle; selecting the same job does not reset it.
Work progress, assignments, housing, stock and recruitment survive saving/loading.
Recruitment has no ongoing wages, food or morale costs in this starter version.

Recruited people appear in your physical village with job labels and simple
walking/working presentation. The production simulation is independent of their
cosmetic animation: they do not deplete individual wilderness resource nodes.
There are no raids, breeding, villager death, furniture editor or multiplayer.

## M9 / M9.1 progress

M10 uses %APPDATA%\PrimalboundWorldPrototype\m10_progress.json plus .bak.
Esc > Import M9 / M9.1 progress... requires confirmation and copies the validated
m9_progress.json (shared by M9 and M9.1). It preserves campaign, coins, materials,
gear, favourites, companions, saddles, stance and skill cooldowns. One village
starter kit is added. Import replaces current M10 progress, preserving the previous
valid M10 checkpoint as backup; original M9 bytes stay unchanged. A failed write
does not mutate the running expedition. Existing old scenes remain testable.
The live browser game, main branch and production database are not changed.

## Verification scope

New M10 checks exercise weighted probability boundaries, real death callbacks,
replay/dungeon loot, overflow, build spending, house entry and healing, villagers,
production across maps, pause, menus, WASD/mount interaction, import, corrupt-save
recovery and a separate-process restoration of the exact next loot roll.
All retained gameplay suites are run too; consult the supplied logs and
TEST_RESULTS.txt for actual completion. Windows tests run the packaged executable
headlessly, not a player's GPU/audio device. Linux images are real engine captures
with staged building/resources and recruited-worker fixtures, not concept art.
Placeholder geometry and occasional pose overlap remain. Accelerated Linux test
exits may report existing audio-object cleanup warnings; those logs are retained.
