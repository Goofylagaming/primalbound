# Primalbound World — M9.1 / Saddled Trails

Standalone offline Godot 4.7.2 3D dinosaur-companion RPG for Windows x86-64.
Developed on `ai/primalbound-world-m9-1`, isolated from the live browser game.
Extract the Windows ZIP into a new folder and run `PrimalboundWorld.exe`.

Approach your companion and press **F > Attach Trail Saddle > Ride**. One starter
saddle is included. WASD or click to ride; **F** safely dismounts. **V** is the new
Assist/Passive shortcut. All three recruited companions support visible saddles.
Mounts are outdoor travel-only and do not make the rider immune to damage.

M9 retains all 200 outdoor maps, 10,000 sequential encounters, visible equipment,
crafting/loot, companion abilities and local saves. These maps reuse deterministic
blockout layouts rather than being 200 handcrafted worlds.

M9.1 loads existing M9 progress automatically and saves to `user://m9_progress.json`. Esc > Import M8 progress asks for
confirmation before copying M8 into M9 with a backup. Original M8 remains intact.
Riding is transient; loading or changing maps returns the explorer safely on foot.

## Keyboard travel

W moves forward relative to the camera, S backward, A left and D right. Works
on foot and with every saddle mount. Release to stop; diagonals are not faster.
WASD cancels old click paths, gathering, attacks and companion casts. A fresh
world-click takes over again. Menus, pause, text focus and focus loss suppress
keyboard travel; release and press again afterwards. F still interacts/dismounts.
M9.1 is save-compatible with M9; no M9 import or new expedition is necessary.

## Build and verify

Open `project.godot` in Godot 4.7.2, with matching Windows export templates.
`python scripts/verify_m9.py --godot <path>` runs the source and reload suites.
`scripts/run_tests.ps1` and `scripts/build_windows.ps1` run verification/packaging.
See `docs/PLAYTEST_M9.md` for controls, save/import behaviour and limitations.
New code is in `scripts/riding/`; older scenes/saves are retained for regression.
No paid models, account system or hosted service is required.
