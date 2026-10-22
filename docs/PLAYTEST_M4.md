# M4 — The Wildlands Atlas / playtest

## Launch
Close older builds. Extract the entire Windows ZIP into a NEW folder and open
PrimalboundWorld.exe. The HUD reads M4 / THE WILDLANDS ATLAS. This is an unsigned
Windows x86-64 development build; no Godot, Java, login or server is required.

M4 starts a NEW offline expedition with an equipped spear, 5 Field Dressings,
80 expedition coins, and a 160-unit pack. M3 saves are left untouched.

## Controls
- Left-click: move to a destination, approach a service/resource, or attack.
- Right-drag / wheel: rotate camera / zoom.
- Tab: world atlas. Select a town, then Travel to town.
- R: local routes. Click a marker to WALK there, not teleport there.
- H: consume one Field Dressing to heal 40 HP. Town fires heal freely.
- I / J: pack / campaign journal. M: sound toggle.
- F5 / F9: save / load. Esc: close an overlay or pause.

## Towns, regions, dungeons and landmarks
1. Verdant Expanse / Mosswatch / stages 1-50.
   Rootbound Catacombs; Sanctuary Grove.
2. Ashen Badlands / Cinderrest / stages 51-100.
   Embervault; Fossil Observatory.
3. Drowned Delta / Reedhaven / stages 101-150.
   The Sunken Archive; Tideglass Shrine.

Each outdoor region is 180 x 180 metres, with a town, five wilderness route
markers, gathering nodes, a dungeon entrance and a special landmark.
The world atlas is an original connected-landmass design with branches, river
systems, mountain spine and islands inspired by the provided layout reference.
Town travel loads another scene. It is NOT a seamless continent yet.
The remaining 17 biomes and Tier 2-10 are shown as NOT BUILT; travel is disabled.

## Recommended first playtest
1. Walk to the outfitter in Mosswatch; buy the first pack upgrade for 60 coins.
   Capacity must change from 160 to 320. These are MATERIAL UNITS, not grid slots.
2. Gather wood/fibre/flint outside town. Sell a small quantity to the merchant.
   Transaction quantity may be 1, 5 or 10; button prices are per-unit coins.
   Insufficient funds, missing items, or a full pack must cause no partial change.
3. Deposit materials in Shared Town Storage. Travel to Cinderrest or Reedhaven
   using Tab, then withdraw from that town's chest. Storage is shared, 2000 units.
4. Consult the town keeper: visit all three towns AND all three special landmarks.
   Each landmark grants 40 coins and bond XP once. The completed survey pays
   180 coins once. The journal tracks discoveries.
5. Return to Verdant Expanse and use R to walk to Fernway Trail, the first route.
   Click its marker and Begin encounter. Click the spawned dinosaur to fight;
   Ember assists. Return to the marker to begin the next stage.
6. Stage 10 is a guardian with a dodgeable orange stomp warning. After it, the
   second route (11-20) opens. Each biome has five routes and 50 encounters.
   Stage 50 finishes Verdant; stage 51 begins Ashen. Stage 100 opens Delta combat.
   Towns/landmarks/dungeons are open for exploration from the start, but campaign
   encounters must be cleared in order. Replays grant reduced coins, no repeated XP.
7. Approach the region's physical dungeon entrance. Defeat BOTH side-room
   sentries and the guardian, then open the reliquary. Loot is locked until all
   three fall. First clear: 150 coins, journal seal, 35 bond XP and 60 combat XP.
   Repeat clears pay 20 coins. Only one claim per run. Return via entrance or
   atlas outside combat. Dungeon enemy health resets on exit or reload.
8. Save with F5, close, reopen. Check pack upgrades, coins, bank, discoveries,
   completed stages and dungeon seals. Repeat the survey turn-in: no second payout.

## Pack, storage and upgrades
- Pack: 160 units initially; 320 for 60 coins; 640 for a further 180 coins.
- Shared storage: 2000 units. Coins and equipped spear do not consume pack space.
- Spear rank 1: 90 coins; rank 2: 240 coins AND stage 10 cleared.
- Armour rank 1: 90 coins; rank 2: 240 coins AND stage 10 cleared.
- Armour reduces incoming damage by 15% per rank; armour is a stat upgrade,
  not a new visible armour mesh. The existing spear remains hand-attached.
- Craft Field Dressing: 2 fibre + 1 wood. Resting fire: free full healing.
- Merchant buys: fibre 1, wood 2, flint 2, dressing 6, ash ore 4,
  river reed 3, ancient fragment 15 coins per unit.
- Merchant sells: fibre 4, wood 6, flint 6, dressing 18, ash ore 10,
  river reed 8. Amber Seals are not sellable.

## Saving and safety
Windows: %APPDATA%\PrimalboundWorldPrototype\m4_progress.json
The .bak file holds the previous valid save; verified temporary writes precede
replacement. Corrupt primary falls back to backup. If both are unreadable,
autosave stays blocked until New expedition is explicitly confirmed.
Autosave runs outside combat every 15 seconds and after town transitions.
Saving/loading and instant travel are blocked during combat. Death returns you
to the current town, retains inventory and does not clear an unfinished stage.

Coins, inventory/bank, equipment ranks, skill XP, bond, frontier stage, visits,
landmarks, dungeon seals, outdoor position and health persist. A save made inside
a dungeon reloads safely in its town. Living enemies, unfinished encounters and
resource cooldowns reset on region travel/reload. This is intentional for M4.
No existing M3 file, live account, web currency or web save is read or migrated.

## Known scope and limitations
- 150 generated encounter definitions across 15 reusable sites, NOT 150 unique maps.
- Three themed outdoor regions use a shared first-pass spatial layout; the towns
  share a building arrangement. Three dungeons also share a starter floor plan.
- The landscape is flat; roofs/building interiors are not enterable.
- Catalog enemy names follow the web game, but raptor and rex meshes are reused
  as placeholder archetypes, not accurate models of every named species.
- Ember remains invulnerable. There is no login, multiplayer, trade between
  players, online economy, or full Sanctuary collection manager.
- Stat balancing is first-pass and separate from the web game's numbers.
- Windows automatic tests are headless; please test graphics, sound and feel.
