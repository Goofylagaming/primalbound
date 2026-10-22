# Primalbound World — M6 / The Ten Expeditions

Standalone offline Godot 4.7.2 3D dinosaur-companion RPG for Windows.
Developed only on `ai/primalbound-world-m6`; no browser-game branch or backend is
modified. Extract the Windows ZIP and run `PrimalboundWorld.exe`.

**Tab > tier + biome > Explore this map** visits all 200 simple regional maps.
Twenty biomes appear in every tier. Five route sites per map support a full
10,000-encounter catalogue (1,000 per tier, 50 per biome). Exploration is open;
campaign progression remains sequential. R opens clickable local walking routes.

Maps reuse four route-layout families with deterministic variation, terrain
palettes and placeholder scenery. All dungeons share a starter layout. These are
playable blockouts, not 200 handcrafted maps. Town services, shared bank, upgrades,
Sanctuary roster, personal companion XP and saved progress are retained.

M6 uses `user://m6_progress.json`; explicit M5 import is available in the pause
menu with confirmation and backup. No automatic overwrite of older saves.

## Build and verify

Open project.godot in Godot 4.7.2. Install matching Windows export templates.
`python scripts/verify_m6.py --godot <path-to-godot>` runs the complete source
regression set, including original M3, M4, M5 and new M6 suites and reload tests.
On Windows, `scripts/run_tests.ps1` and `scripts/build_windows.ps1` provide the
same checks and packaging. See `docs/PLAYTEST_M6.md` and `docs/BUILD_STATUS.md`.

New code lives in `scripts/expedition/`. The older scenes remain available for
regression testing. No paid assets or hosted services are required.
