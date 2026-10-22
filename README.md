# Primalbound World

A separate Godot-based 3D RPG prototype for **Primalbound World**. This branch is intentionally isolated from the live browser game and its account, economy, database, saves, and Render services.

## Milestone 1: playable movement slice

This build contains:

- A controllable placeholder human explorer.
- Left-click movement over a navigation region.
- A raised camera with right-drag rotation and mouse-wheel zoom.
- A placeholder raptor companion that follows the explorer.
- One clickable **Mosswood Fern** gathering node.
- A small placeholder outpost and wilderness clearing using the forest-green, charcoal, moss, and amber palette.
- A headless smoke test covering scene creation, movement, camera limits, companion following, gathering, cooldown, and respawn.

This milestone deliberately does **not** include decorative account screens, live authentication, multiplayer, shared rewards, or browser-game save transfer.

## Play the Windows build

1. Download the `PrimalboundWorld-Windows-M1` artifact from the latest successful **Godot Milestone 1** GitHub Actions run.
2. Extract `PrimalboundWorld-Windows-M1.zip`.
3. Double-click `PrimalboundWorld.exe`.

Controls:

- **Left click** on the ground to move.
- **Left click** the glowing Mosswood Fern to approach and gather it.
- **Right mouse drag** to rotate the camera.
- **Mouse wheel** to zoom.

## Open in Godot

Use Godot **4.7.2 stable**, standard GDScript build.

1. Open Godot Project Manager.
2. Import this folder's `project.godot`.
3. Run the main scene.

## Test locally

PowerShell:

```powershell
./scripts/run_tests.ps1 -Godot "C:\Path\To\Godot_v4.7.2-stable_win64.exe"
```

Equivalent commands:

```text
godot --headless --path . --editor --quit
godot --headless --path . --script res://tests/milestone_1_test.gd
```

## Export Windows locally

Install the matching Godot 4.7.2 export templates, then run:

```powershell
./scripts/build_windows.ps1 -Godot "C:\Path\To\Godot_v4.7.2-stable_win64.exe"
```

The executable is written to `build/PrimalboundWorld.exe`.

## Next implementation milestone

After this slice is validated by a player test, the next build adds the wider first-prototype loop: more gathering nodes, a crafting station, enemies, companion combat assistance, a short quest chain, a boss, and local save/load. Authentication and multiplayer remain separate later milestones and will require server-authoritative validation before any shared trading or rewards.
