# Primalbound World M15 — Strongholds & Style

M15 builds directly on M14 Siege & Supply. All 200 independent homesteads, raids, caravans, specialists, storage upgrades, stockpile crafting, mounts, WASD, companions and campaign progression remain.

## Stronghold construction
Each map-local homestead now owns its own stronghold layer: 8 wall positions, 4 watchtower positions, up to 3 guard-post upgrades and up to 2 repair-crew assignments. These are separate from the ten normal village plots.

Walls consume local stockpile/carried materials and reduce raid breach damage. Two wall sections unlock watchtowers. Watchtowers add automatic raid volley damage. Guard posts increase local guard capacity. Repair crews are recruited residents who stop gathering/specialist/guard work and restore settlement integrity during an active raid every few seconds.

Stronghold state is fully map-local. Building walls in Mosswatch does not fortify another biome.

## Model/style upgrade pass
M15 adds a first higher-detail procedural model pass: stronghold palisades and watchtowers, upgraded house/storehouse roof/brace/window dressing, and visibly different weapon silhouettes for daggers, curved blades, axes, maces, warhammers, spears, halberds and greatswords. Existing licensed character rigs remain unchanged; this milestone upgrades attached equipment and settlement geometry rather than replacing the animation skeletons.

## Ten-tier melee arsenal
The original 24 Scout/Boneguard/Iron Warden items remain valid for old saves. M15 adds 150 new items: 10 tiers, each with 9 melee weapon families, a shield and five armour pieces.

Weapon families: Dagger, Scimitar, Longsword, Battleaxe, Mace, Warhammer, Spear, Halberd and Greatsword. Families differ in damage, attack interval, reach, handedness and damage style (stab/slash/crush). Daggers are fast/light; warhammers and greatswords are slow/heavy; spears and halberds trade shield use for reach.

New equipment tiers unlock every 1,000 campaign stages: Tier 1 at the start, Tier 2 after stage 1,000, through Tier 10 after stage 9,000. Crafting still uses the current village stockpile first, then the carried pack. Town-bank materials are never spent automatically.

The equipment schema now includes a class field and attack style so future Ranged and Magic classes can plug into the same system without replacing melee saves.

## Future class direction
Ranged will later use bow/crossbow/thrown-style families with ammunition/damage-type choices. Magic will use staves/wands/powered focuses and separate combat, utility and movement spell families with original Primalbound names. M15 does not enable Ranged or Magic combat yet.

## Safe M14 import
M15 writes `%APPDATA%\\PrimalboundWorldPrototype\\m15_progress.json` and `.bak`. Esc > Import M14 progress copies the complete M14 expedition and adds empty local stronghold records. It does not invent walls, towers or repairers, and the M14 file remains unchanged.

## Verification
M15 adds 184 Stronghold & Style assertions plus a separate persistence check. Total retained source coverage is 2,569 assertions plus 13 separate-process persistence/reload suites. This includes the all-200-map generation/navigation test and the packaged Windows executable regression. Automated verification is not a full human balance playthrough or a GPU/audio benchmark.
