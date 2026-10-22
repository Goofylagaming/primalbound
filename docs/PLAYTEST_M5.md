# M5 — The Living Sanctuary / playtest

## Launch

Close older builds. Extract the entire M5 Windows ZIP into a **new folder** and
run `PrimalboundWorld.exe`. The HUD must read `M5 / THE LIVING SANCTUARY`.

M5 begins a new offline expedition. It uses
`%APPDATA%\PrimalboundWorldPrototype\m5_progress.json`. M4's
`m4_progress.json` remains untouched.

## Recommended companion playtest

1. In Mosswatch, walk to **Sanctuary Lodge / Companion Roster** near the western
   side of town. Ember should be the only recruited companion.
2. Open a stage-one route and fight. Ember should follow, assist and gain
   personal XP on the first clear. Replaying a stage pays reduced coins and no
   additional first-clear companion XP.
3. Clear stages 1–10 in order. Return to the Sanctuary. **Cinder** should now be
   recruitable and become active when recruited.
4. Start another encounter with Cinder. Its rex archetype should use heavier,
   slower attacks than Ember. Return to the Sanctuary and swap back to Ember;
   Cinder's XP must remain.
5. Use the atlas to visit all three regions and survey Sanctuary Grove, Fossil
   Observatory and Tideglass Shrine. Earn at least one dungeon seal by defeating
   both sentries and the guardian, then opening the reliquary.
6. Return to the Mosswatch Sanctuary. **Tide** should now be recruitable. Tide
   should use the lighter raptor archetype and noticeably faster attack rhythm.
7. Press **K** anywhere to inspect the companion journal. Recruitment and
   swapping still require physically visiting the Sanctuary outside combat.
8. Save with F5, close, reopen and load. Verify the recruited roster, active
   companion, personal XP, campaign progress, equipment, inventory and region.
9. Corrupting or removing the M5 save must never overwrite M4 or the browser
   game. A corrupt primary M5 file should recover its valid `.bak`.

## Existing M4 world systems retained

- Three 180 x 180 m outdoor regions and three towns.
- 150 sequential campaign encounters across 15 route sites.
- Three enterable dungeons with two sentries, guardian and reliquary.
- Merchants, pack upgrades, equipment ranks, crafting and shared storage.
- World/local atlas, click-to-move, camera controls and local persistence.

## Current limitations

- One companion is active at a time; companions at the Sanctuary are represented
  in the roster UI rather than physically roaming a large paddock.
- Cinder and Tide use licensed rex/raptor placeholder archetypes. They are not
  final species-specific art.
- Companion abilities are differentiated by damage, speed and attack rhythm;
  active skills, status effects and command wheels are later milestones.
- Region travel remains scene-based rather than a seamless continent.
- Ember and other companions remain invulnerable in this prototype.
- Offline saves are editable and are not authoritative multiplayer characters.
