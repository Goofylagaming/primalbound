# Armoury loadout focus — 23 October 2026 (Brisbane)

Base: Outpost Facilities release `12d44146024661406b8d5cf1de11c9840028a68c`.

## Player-facing change

The Armoury no longer renders every owned dinosaur as a large portrait selector. The selected loadout is now the visual focus: Current battle pack plus any saved Sanctuary pack presets can be selected from a view-only group selector. Up to three members are shown as large portrait cards with growth, level and their three equipment slots. Choosing a saved pack in the Armoury does not change `save.active` and does not move equipment.

All other owned dinosaurs are shown in a compact, searchable list with name, species, growth, level, equipped-piece count and Sanctuary Mission status. Selecting one only changes the Armoury inspection target. The three displayed loadout portraits remain visible so it is always clear which group is being managed.

Auto Equip Selected keeps its existing behaviour. Auto Equip Party is renamed Auto Equip Displayed Pack and targets the currently displayed Armoury group, including a saved preset, without switching the battle party. Existing no-theft and set-preservation rules remain in `autoEquipBest`.

The selected dinosaur's detailed equipment slots, set bonuses, comparisons, upgrades, locks and breakdown controls are unchanged.

## Compatibility

No save schema or account/database changes. Existing saved packs, missions, equipment, locks, growth, crafting, facilities and cloud saves are reused directly. Missing members in an imported saved pack are shown in the group selector but never fabricated as dinosaurs.

## Validation

A pure read-only Armoury grouping module covers current party, saved presets, missing members, reserve exclusion and equipped counts. The normal game/server CI remains the release gate. The public deployment verifier checks the new Armoury markers and styles before the live branch is considered deployed.
