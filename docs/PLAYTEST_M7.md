# Primalbound World M7 — The Field Armoury

Extract the Windows ZIP into a NEW folder and run PrimalboundWorld.exe. The title
panel must say M7 / THE FIELD ARMOURY. Offline Windows x86-64 prototype; no account,
server, browser game, paid assets or Godot editor installation is needed to play.

## Start here

Press E. The explorer starts wearing Trail Scout armour, a sword and a shield;
a two-handed spear is also in the gear bag. Select an item, compare its stats,
then Equip. Click a worn slot to unequip. Drag the preview character to rotate.
Equipment updates both the preview and the explorer walking in the actual world.

Hold Space to raise an equipped shield. Guard reduces frontal direct hits only
(120-degree cone), drains while held, and spends more guard when a hit connects.
An empty meter breaks guard. Release and press Space again after recovery.
You cannot attack or walk while guarding. Click-to-move cancels the stance.
Rear attacks and orange guardian ground attacks bypass the shield; move out of
the orange circle. Armour still applies. Shield blocking never gives invulnerability.

Sword: 0.70-second attacks, 2.25-metre attack range.
Spear: 1.00-second attacks, 3.30-metre attack range; occupies both hands.
Unarmed: available by removing the weapon. Damage lands after a wind-up, not on click.
Equipping a spear removes the shield from the worn slot, NOT from owned inventory.

## Equipment progression

24 catalogue items: sword, spear, shield, head, chest, bracers, greaves and boots
in three original sets. Seven worn slots (sword and spear share the main-hand slot).
Trail Scout is available immediately; Boneguard acquisition unlocks after campaign
stage 10; Iron Warden acquisition unlocks after stage 50. Touring late maps does not
unlock purchases or grant higher earned-tier power.

Visit a town Outfitter for crafting, purchases, material-pack upgrades and dressings.
Crafting shows its exact materials before the transaction. Purchases show coin cost.
Guardian first clears award one item; dungeon first clears award one item. Replays
still use the old coin rules but do not duplicate first-clear equipment rewards.

The gear bag holds 60 items including worn copies, separately from the material pack.
Overflow rewards are retained in reward storage; E > Collect stored rewards claims
as many as fit. Equipped last copies cannot be sold or salvaged. Spare copies can.
Sell at a town merchant. Salvage outside combat, after explicit confirmation, for
materials. A full material pack refuses salvage without destroying the item.

The equipment screen shows actual damage, interval, reach, armour and guard strength.
Item comparisons show base-item differences, before the earned-tier multiplier.
Armour contributions add, capped at 60%; full Scout/Boneguard/Iron sets give 15/30/45%.
Shield frontal reduction is 45/55/65%. Legacy upgrade ranks do not add a second bonus.
Earned-tier scaling is applied once to the explorer's new weapon damage.

## Controls and retained content

Left click: move, interact, attack. Right drag: orbit camera. Wheel: zoom.
E: equipment. Space (hold): shield guard. Tab: world atlas. R: local walking routes.
K: companion journal. H: dressing. F5: save. F9: load. Esc: close panel / pause.
All 200 maps, 10,000 sequential campaign encounters, towns, shared MATERIAL storage,
landmarks, dungeons, and the Ember/Cinder/Tide Sanctuary roster remain available.
Equipment cannot be swapped, sold, crafted or salvaged during combat or transitions.

## Saves and importing M6

M7 uses %APPDATA%\PrimalboundWorldPrototype\m7_progress.json and a .bak checkpoint.
It never automatically loads or overwrites M6. Esc > Import M6 progress... asks for
confirmation before copying a validated M6 checkpoint into M7. The previous valid
M7 checkpoint is backed up. The original M6 file is unchanged.

M6 paid weapon ranks become Scout/Boneguard/Iron spears; paid armour ranks become
matching visible armour pieces. These converted items are grandfathered in even if
their new purchase gate is not reached. Coins, materials, bank, campaign, map records,
health and companion progression are preserved. Imported explorers wear the spear;
select a sword and shield in E to try the new style.

## Verification and limitations

Source suites: 157 equipment checks plus 1,300 retained assertions and five separate-
process save/reload suites. Includes physical mouse Equip, preview synchronization,
all three sets, directional/rear/ground damage, block exhaustion/recovery, actual
sword combat with companion support, Tier 10 travel and exact saved appearance.
The retained map suite instantiates and navigation-checks all 200 M6 map variants;
M7-specific integration checks representative travel, not a human playthrough.
The release pipeline separately runs every suite from the packaged Windows EXE.
Consult the accompanying TEST_RESULTS and workflow logs for the particular build.

Art is simple segmented, bone-attached geometry over the existing licensed character,
not custom deforming clothing. Some pose overlap remains possible, especially around
large head/hair geometry. There are no bows, axes, capes with cloth physics, item
rarity rolls, gear banking, multiplayer or online trading in this milestone.
No claim is made about full-campaign balance or graphical performance on your PC.
Linux graphical captures are inspected; Windows execution tests are headless.
Accelerated headless shutdown can warn about AudioStreamWAV/playback objects; this
is recorded, not treated as a passed graphical/audio hardware test.
