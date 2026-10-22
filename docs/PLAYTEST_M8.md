# Primalbound World M8 — The Bonded Hunt

Extract the Windows ZIP into a new folder and run PrimalboundWorld.exe.
The title panel must say M8 / THE BONDED HUNT. Offline Windows x86-64 prototype.
No account, paid asset, server or Godot editor installation is needed to play.

## Companion commands

Select an enemy with left click, then press Q or click the companion skill button.
The companion must be in Assist mode, nearby, and have its skill available.
Skills use simulation-time cooldowns: pausing freezes them. Saving and travelling
retain them. Switching a companion or refreshing its stats does not reset them.

Ember — Pack Rally: +35% explorer AND companion damage for six seconds; 18-second
cooldown. Has a short 0.35-second wind-up and needs a visible nearby combat target.
The bonus and the existing earned-tier multiplier are applied once each.

Cinder — Breaker Bite: approaches via navigation, winds up for 0.55 seconds, then
lands a double-strength companion bite. A hit interrupts pending melee and stomp
attacks. Normal creatures stagger for 1.5 seconds; guardians for 0.65 seconds.
The guardian's next stomp is delayed at least three seconds. Cooldown: 16 seconds.

Tide — Hamstring: approaches via navigation and lands a 1.5x companion strike after
a 0.30-second wind-up. Enemy movement is halved for four seconds; attack timings
are not slowed. This does NOT interrupt guardian ground attacks. Cooldown: 12 seconds.

Cinder and Tide are still recruited through the existing Sanctuary requirements.
This milestone does not grant locked companions or unearned campaign progress.

F toggles Assist / Passive. Assist attacks your selected target; Passive follows
without attacking. X recalls the companion, cancels your current attack/cast and
selects Passive. It does not teleport you to safety or disengage enemies for free.
Click to retreat; press F again to re-enable Assist when ready.

Committed skills keep their cooldown when cancelled or missed. Movement commands,
Recall, target changes/death and map transitions cancel unfinished casts. A melee
skill must still be within reach and have a clear line of sight when it lands;
it cannot damage through solid scenery. Approach attempts expire after five seconds.
New commands are blocked while pause, equipment, service or atlas panels are open.
Opening the pause menu freezes gameplay; the other existing panels are not a pause.

## Clearer combat feedback

The top-centre target panel shows health, temporary stagger/slow status and a
countdown when a guardian winds up its orange ground attack. Ground attacks still
bypass shields. Move out of the orange circle or interrupt with Cinder in time.
The bottom action bar shows the current skill, readiness, cooldown and stance.
K opens the Bond journal, which includes skill descriptions and six recent events.
A short Bond tab label keeps all journal tabs visible at the default resolution.

## Equipment improvements

E opens the existing visible equipment screen. Best sword + shield and Best spear
select the highest-rank OWNED gear for that style and armour slots. These buttons
never buy, craft, sell or delete items. The spear clears the off-hand worn slot;
the shield remains owned. A missing requested weapon rejects the whole operation.
A sword setup without an owned shield leaves the shield slot empty.

Favourite protects EVERY owned copy of that item type from sale and salvage,
including spare copies. Unprotect restores normal disposal rules. Worn-last-copy
protection still applies independently. Favoured items show [FAV] in the gear list.
Favourites and the exact worn appearance persist through travel and save/reload.
All equipment operations remain unavailable during combat and transitions.

## Existing controls and content

Left click: move / interact / attack. Right drag: rotate camera. Wheel: zoom.
Q: companion skill. F: Assist / Passive. X: Recall. Space (hold): shield guard.
E: gear. K: Bond journal. Tab: atlas. R: local walking routes. H: field dressing.
F5: save outside combat. F9: load outside combat. Esc: close panel / pause.
The existing 24 gear items, three sets, crafting, first-clear loot, overflow reward
storage, all 200 map variants, 10,000 sequential encounters and Sanctuary remain.

## Importing M7 safely

M8 writes %APPDATA%\PrimalboundWorldPrototype\m8_progress.json, with a .bak file.
It does not automatically load or overwrite older milestones.
Esc > Import M7 progress... asks for confirmation before replacing current M8
progress with a copy of M7. The previous valid M8 checkpoint is backed up; M7's
original bytes remain unchanged. Coins, materials, gear, equipped appearance,
companions and campaign/map records are preserved. New commands start in Assist.
Malformed saves and failed destination writes do not change the running expedition.

## Verification scope and limitations

138 new M8 assertions plus 1,457 retained assertions: 1,595 assertions overall.
Six separate-process persistence suites cover M3 through M8. The pipeline repeats
all suites from the packaged Windows executable, not just the editor project.
M8 tests include real key/button input, each skill, winding-up damage, interruption,
slow expiry, line of sight, navigation approach, cancellation, cooldown persistence,
normal sword/companion victory, dungeon enemy integration, gear protections and
atomic import. The retained M6 suite generates and navigation-checks all 200 maps.
M8-specific integration checks representative maps, including Tier 10.

Tests use controlled progression/enemy fixtures for skills and higher-tier travel.
They are not a human playthrough of the entire campaign or a balance certification.
Graphical screenshots are actual in-engine Linux captures with staged equipment
and combat fixtures. Windows tests are headless; no claim is made about graphical
performance or audio-device output on a player's Windows PC. Placeholder segmented
armour, shared dinosaur archetypes and possible pose clipping remain. No ranged
weapons, multiplayer, online trading or extra paid services were added.
Some retained accelerated Linux reload suites can report audio-object shutdown
warnings; test success does not conceal those warnings. Inspect the supplied logs.
