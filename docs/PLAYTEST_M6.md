# M6 — The Ten Expeditions

Extract the entire Windows ZIP into a NEW folder and run PrimalboundWorld.exe.
The HUD must read **M6 / THE TEN EXPEDITIONS**. This is an unsigned, offline,
Windows x86-64 development build. No Godot editor, Java, account or server required.

## What is built

All ten expedition tiers now contain all twenty biomes: **200 explorable outdoor
maps**, each 180 x 180 metres. Maps are assembled deterministically on demand,
using four route-layout families, per-map route offsets and scenery seeds, and
twenty biome palettes/prop themes. These are deliberately simple blockout maps,
not 200 individually sculpted landscapes or a seamless continent.

Each map has a town with merchant, outfitter, resting fire and shared bank;
five physical campaign route markers; gatherable resources; a special landmark;
and a physically entered dungeon. Dungeons reuse one starter floor plan with
biome names/colours and tier-scaled enemies. Mosswatch in each tier has a Sanctuary.
Only the current region is instantiated; travel unloads the previous region.

The encounter catalogue covers **10 tiers x 1,000 stages = 10,000 encounters**,
with 50 encounters per biome and a guardian every tenth stage. Encounter sites
are reused for ten stages apiece. Dinosaur meshes remain rex/raptor placeholders.

## Try the new maps immediately

Press **Tab**, choose a tier in the left dropdown and a biome in the right
(or click a town on the map), then choose **Explore this map**. All 200 maps are
open for exploration from the start. **Go to campaign town** returns you to the
town containing your next eligible encounter. **Return to Sanctuary** returns
you to Tier 1 Mosswatch. Neither option teleports during combat.

Press **R** for the local map, then click a route/landmark/dungeon marker to WALK
there. Pressing the marker's world interaction opens its encounter/service panel.
Higher-tier map exploration does not complete any campaign stage or grant power.
Routes ahead of your current stage say **Survey route**, not "not built".

For an easy visual tour, visit Tier 2 Frostfang Reach, Tier 4 Crystalline Caverns,
Tier 7 Sulfur Maw, and Tier 10 Primordial Throne. The scenery is intentionally basic.

## Campaign and rewards

Campaign fights unlock sequentially, starting at stage 1. Finish each stage,
then return to its route marker for the next. Every ten stages opens another
route; every fifty opens another biome; every thousand opens the next tier.
Town/landmark exploration stays open even when encounters are locked.

Enemy strength and coin rewards increase by tier. Earned tier ascension adds
0.65 to the explorer/active-companion attack multiplier per completed tier,
reaching x6.85 in Tier 10. This is earned progression, not a benefit from visiting
higher-tier maps. Existing spear, armour, pack upgrades and companion XP remain.
Balancing is first-pass; this is not a claim that the entire 10,000-stage grind
has been playtested by a human.

Every earned-tier dungeon has two sentries and a guardian. Defeat all three,
then open the reliquary. Each tier/biome has a separate permanent seal. First
clear pays 150 x tier coins and 50 active-companion XP; replays pay 20 x tier coins.
The reliquary can be claimed only once in a run. Unfinished fights reset on exit.
A dungeon in an unearned tier is explorable in **survey-only** mode, with no
spawned guardians or claimable combat loot.

Landmarks record their tier and biome separately. In an earned tier, the first
visit pays 40 x tier coins and 15 active-companion XP. A survey-only higher-tier
visit records the landmark without rewards; it does not defer a second claim.

A town keeper offers one completion cache for each fully cleared tier:
1,000 x tier coins, with duplicate-claim protection. The original three-town
survey still pays 180 coins once and is completed in Tier 1. Cinder and Tide
retain their original M5 recruitment conditions.

## Controls

Left click: move / interact / attack. Right-drag: camera. Wheel: zoom.
Tab: tier/world atlas. R: local route map. H: use Field Dressing.
I: pack. J: route journal. K: companions. M: sound.
F5/F9: local save/load outside combat. Esc: close overlay or pause.
Town fires provide free healing. Storage and companion roster are shared across
all tiers; coins are offline prototype currency, not browser-game currency.

## Saving and importing M5

M6 saves to `%APPDATA%\PrimalboundWorldPrototype\m6_progress.json`, with a verified
write and `.bak` recovery. Tier, biome, health, outdoor position, campaign,
map visits/discoveries/seals, tier caches, bank, inventory, upgrades and companion
roster/XP persist. Dungeon saves reload in their town; unfinished runs reset.
Saving, loading, instant travel and new-expedition reset are blocked in combat.
Corrupt primary saves recover from backup; if neither is valid, autosave is blocked.

M6 does not automatically read M5 progress. To copy it, use **Esc > Import M5
progress...** and confirm. The original M5 file is not changed. This replaces
M6 progress, preserving the previous valid M6 checkpoint as its backup. Failed
validation or failed disk writes do not replace the running expedition.
M3, M4, M5 and browser-game saves remain separate.

## Verification scope

Automated tests instantiate all 200 outdoor maps and check baked navigation to
every service, all five routes, landmarks and dungeon entrances. They test all
10,000 encounter definitions and sequential domain progression, live fights at
each tier's final guardian using controlled progression/equipment fixtures,
physical late-tier dungeon entry/combat/rewards, UI-driven Tier 10 travel, mouse
movement, cross-tier bank transfers, invalid saves and backup recovery.
A separate process verifies a Tier 10 final-biome checkpoint with 200 map visits.

Graphical captures are actual Godot-rendered Linux software-OpenGL frames.
Automated Windows checks are headless; graphics/performance and subjective sound
on your own Windows PC still need hands-on testing. No multiplayer or cloud save.
