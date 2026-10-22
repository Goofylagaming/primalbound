# Primalbound World — M5 / The Living Sanctuary

Standalone offline Godot 4.7.2 3D RPG prototype for Windows. A human explorer
travels with one dinosaur companion while the wider recruited roster lives at
the Mosswatch Sanctuary.

M5 retains M4's three explorable regions, towns, merchants, shared storage,
150-stage campaign and three dungeons, then adds persistent companion
recruitment, swapping, personal XP, levels and three combat roles.

This is **not** the live browser game or its account/save backend. Development
is isolated on `ai/primalbound-world-m5`. M5 writes only
`user://m5_progress.json`; M4 and browser saves are not read or overwritten.

## Play / controls

Extract the Windows ZIP into a new folder and run `PrimalboundWorld.exe`.

- Left click: move, interact or attack.
- Right drag / wheel: rotate camera / zoom.
- Tab: world atlas. R: local routes.
- K: companion journal. Recruit and swap at the Mosswatch Sanctuary.
- H: Field Dressing. I/J: pack/journal. M: sound.
- F5/F9: local save/load. Esc: pause.

See `docs/PLAYTEST_M5.md` for the recommended route and current limitations.

## M5 companion roster

- **Ember / Velociraptor / Vanguard** — balanced starter.
- **Cinder / juvenile Tyrannosaurus / Breaker** — heavy, slower attacks;
  recruit after clearing stage 10.
- **Tide / Austroraptor / Skirmisher** — rapid attacks; recruit after surveying
  all three landmarks and earning one dungeon seal.

Each companion keeps personal XP. Only the active companion earns first-clear
stage, landmark and dungeon XP. Cinder and Tide currently use the licensed
rex/raptor placeholder archetypes already in the prototype.

## Build and test

Open `project.godot` with Godot 4.7.2. Install matching export templates, then
run `scripts/build_windows.ps1` on Windows.

```text
godot --headless --path . --editor --quit
godot --headless --path . --fixed-fps 60 -- --self-test
godot --headless --path . --fixed-fps 60 -- --presentation-test
godot --headless --path . --fixed-fps 60 -- --sanctuary-test
godot --headless --path . -- --sanctuary-reload
```

CI repeats source checks, exports the Windows executable, and runs the Sanctuary
suite again against the packaged executable. See `docs/BUILD_STATUS_M5.md`.
