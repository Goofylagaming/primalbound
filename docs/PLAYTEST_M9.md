# Primalbound World M9.1 — Saddled Trails

Extract the Windows ZIP into a NEW folder and run PrimalboundWorld.exe.
The title panel must say M9.1 / SADDLED TRAILS. Offline Windows x86-64 prototype.
The Godot editor, an account and paid services are not required to play.

## Keyboard movement (M9.1)

W: forward, A: left, S: backward, D: right, relative to the camera's facing.
Works both on foot and mounted. Right-drag still rotates the camera. Holding
multiple directions allows diagonal movement without a speed or acceleration bonus.
Release the keys to stop. The explorer/mount turns to face the movement direction;
this is directional travel, not a separate backwards-walking animation set.

Click-to-move remains available. Starting WASD cancels the previous mouse path,
gathering, attack wind-up and any companion cast; the old action never resumes
on key release. A new world-click takes over from held keyboard movement.
WASD cancels shield guard; pressing Space again stops movement and raises the shield.
Enemies can still hurt you while moving, without forcing you to stop and auto-attack.

Menus (including equipment, atlas and companion), pause, text-field focus and
window focus loss suppress movement. After closing a menu or switching back to
the game, release and press the movement key again. Travel/load/respawn clears
held keys too. World walls and mounted overhead collisions still apply.

M9.1 automatically uses your current m9_progress.json. No new expedition or import
is required for an M9 save. The older Import M8 button is only for M8 checkpoints.

## Saddle and ride your companion

Stand within about three metres of your active companion, outside combat, and
press F (or click the nearby companion prompt). This opens the Companion menu:
Attach Trail Saddle, Ride, Remove Saddle, and Assist/Passive stance selection.
The companion waits while this menu is open. Distance and line of sight are
checked again before applying an action; moving away closes the menu.

One unattached Trail Saddle is included with a new M9 expedition and with M8
imports. Attach it, then select Ride. The saddle becomes visible on the dinosaur;
the explorer uses a seated pose with hand-held gear visually stowed. The gear
remains owned and equipped, and normal armour protection still applies.

Ember, Cinder and Tide can all be ridden once recruited and saddled. This does
not unlock companions or skip their Sanctuary requirements. Prototype raptor
models have a consistent 1.45x visual scale to accommodate the rider in M9.
Travel speeds: Ember 11 m/s, Cinder 10.5 m/s, Tide 12 m/s; on-foot speed is 8 m/s.

Use WASD for direct riding or click the ground for existing navigated travel.
Camera orbit and zoom still work. Press F again to dismount. Dismounting looks
for a nearby clear, reachable floor position; it refuses if all candidates are
blocked. Move to open ground and try again. Mounting also checks head clearance.
There is no free teleport through scenery. Collision uses a simple capsule,
not the exact tail or head silhouette of the placeholder dinosaur model.

Remove Saddle returns it to the tack bag, ready to fit to another companion.
The town Outfitter sells additional Trail Saddles for 60 expedition coins each,
up to three total (attached plus spare). Tack is separate from the material pack
and gear bag. Attaching twice or removing an absent saddle cannot duplicate it.
There is no saddle crafting, durability, saddle rarity or mounted combat yet.

## Controls and restrictions

F now interacts with the nearby companion, or dismounts when riding.
V replaces the old F shortcut for Assist/Passive. The menu and stance button also
change that preference. Q still activates the companion skill; X still recalls.
E: gear, Space: shield guard, Tab: atlas, R: routes, H: dressing, Esc: pause/menu.
WASD: direct movement on foot/mounted. Left click: move/attack/interact; right drag: orbit; wheel: zoom; F5/F9: save/load.

Mounts are OUTDOOR TRAVEL ONLY. Dismount before attacking, using skills, blocking,
gathering, swapping gear/companions or using town services. Mounting and saddle
changes are blocked during combat. A mounted player still takes normal damage;
mounts do not grant invulnerability or a separate health bar. You may dismount
while under attack when a safe local position exists. Your chosen Assist/Passive
preference is preserved rather than permanently changed by riding.

Opening the pause menu freezes mount travel and companion cooldowns. Ordinary
service/atlas panels follow the existing game's non-pausing behaviour. Travelling
to another map, entering a dungeon, respawning or loading safely returns the
explorer on foot; saddle attachments remain. Dungeon riding is disabled.
The existing equipment, three companion skills, all 200 maps, 10,000 sequential
encounters, gathering, crafting and shared material storage remain available.

## Saves and importing M8

M9 writes %APPDATA%\PrimalboundWorldPrototype\m9_progress.json and a .bak checkpoint.
It never automatically reads or replaces an older milestone's progress.
Esc > Import M8 progress... asks for confirmation before copying a validated M8
checkpoint into M9. This replaces the current M9 expedition; its previous valid
checkpoint is backed up. M8's original bytes remain unchanged. Campaign, maps,
coins, materials, gear, favourites, companions, stance and cooldowns are retained.
One free loose saddle is added. A failed destination write leaves the running
expedition unchanged. Corrupt primary saves can recover a valid backup.

Saddles attached to inactive Sanctuary companions remain attached. Riding itself
is intentionally temporary: loading places you on foot with normal collisions,
not on an airborne saddle or a stale companion node. The mount's location is
represented by the explorer's grounded position while riding.

## Verification and limitations

M9.1 adds 80 keyboard checks, for 1,805 total assertions plus seven separate-process
reload suites. Tests dispatch physical key press/release events, rotate the camera,
compare straight/diagonal speed, exercise menus/focus, cancel attacks/gathering,
ride and dismount, collide with walls, travel to Tier 10 and enter a dungeon.
Both source and packaged Windows runners require the WASD completion marker.


130 new M9 assertions exercise physical F/V keys and mouse clicks, saddle fitting,
visible tack and seated pose, stowed equipment, real mounted movement, obstacle
detours, overhead clearance, blocked dismounts, pause, damage, death, every existing
companion archetype, dungeon restriction, Tier 10 travel and M8 migration.
A new-process reload separately checks saddles, gear, stance, cooldowns and maps.
1,595 retained assertions and six older reload suites remain required as well.
The release pipeline repeats all suites from the packaged Windows executable.
Consult the supplied verification logs for the actual result of this build.

Tests use controlled progression fixtures to recruit later companions and inspect
higher tiers. They are not a full human campaign playthrough. Actual Linux engine
captures demonstrate placeholder saddle/rider presentation; Windows gameplay tests
are headless, not a graphical performance certification. Basic segmented armour,
shared dinosaur archetypes and some pose clipping remain. The seated pose is not
a complete custom riding/reins animation set. Some accelerated Linux shutdowns
can report audio-object cleanup warnings; logs retain those warnings.
