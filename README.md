# Primalbound World — M11 / Room to Grow

Offline Godot 4.7.2 desktop prototype for Windows x86-64. Extract the Windows ZIP
into a new folder and run PrimalboundWorld.exe. No account or Godot installation needed.

M11 adds upgradeable village buildings (levels 1–3), up to 18 residents, clearable
and restorable plots, exact/custom and capacity-safe bulk material transfers,
a collapsed-by-default journal and companion controls shown only on selection.
All earlier maps, loot, mounts, WASD, gear and companion skills are retained.

B opens village management; J toggles the journal; click the companion for its
compact controls. F still opens the nearby companion interaction menu. Town bank
and village stock now provide Store All / Withdraw All / Store X / Withdraw X.

M11 uses a separate m11_progress.json. Esc > Import M10 progress... explicitly
copies a valid M10 checkpoint and preserves the original. Read docs/PLAYTEST_M11.md
for progression, controls, limitations and import warnings.

Build only on ai/primalbound-world-m11. No main/browser-game branch or database changes.
python scripts/verify_m11.py --godot <path> runs the complete regression suite.
python scripts/package_m11.py --godot <path> exports with matching Windows templates.
The release pipeline also tests the packaged Windows executable headlessly.
