# Primalbound World — M3 / Mosswatch Reborn

Standalone Godot 4.7.2 offline 3D RPG prototype. A human explorer, raptor companion,
click-to-move gathering, crafting, combat, one quest chain and one boss.
M3 adds licensed skinned models and animations, a bone-attached spear, improved
outpost scenery, obstacle-aware navigation, cutaway foliage and feedback sounds.

This is NOT the live Primalbound browser game or its save/account backend.
Prototype branch: ai/primalbound-world-m3. Do not merge into the browser branch.

## Play / test / build
See docs/PLAYTEST_M3.md for controls, the full route, isolated M3 save location,
known limitations and reproducible commands. Windows builds need no engine install.
The source project needs Godot 4.7.2 Standard; no Blender or Java is required.
The models use native glTF and FBX import. Licences: docs/ASSET_CREDITS.md.

```
godot --headless --path . --editor --quit
godot --headless --path . --fixed-fps 60 -- --self-test
godot --headless --path . --fixed-fps 60 -- --verify-persistence
godot --headless --path . --fixed-fps 60 -- --presentation-test
godot --headless --path . --export-release "Windows Desktop" build/PrimalboundWorld.exe
```

CI tests source, exports an embedded-package Windows executable, and tests that
same executable on Windows. Source and Windows test entry points are identical.
Tests do not touch the normal player save. The architecture separates gameplay
state, persistence, movement/combat, animation presentation, environment/navigation,
audio and HUD. Headless checks are not a substitute for graphical playtesting.

No online authentication, multiplayer, trading, paid service or runtime network
connection is present. M3 saves remain separate from M2 and the web economy.
