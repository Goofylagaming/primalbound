# Primalbound World M1.1 — single-click movement hotfix

## Reproduced defect
The old build moved just 0.028 m after one press/release at the real spawn.
The outpost floor is at y=0.245, but the temporary flat navigation mesh is at
y=0.02. A 0.18 m 3D waypoint threshold could not accept the starting waypoint
below the explorer's feet, so it repeatedly steered back toward the start.
The earlier smoke test teleported to flat ground and therefore missed this.

## Changes
- Increase intermediate-waypoint tolerance to 0.55 m for the existing raised
  outpost. The final horizontal stopping threshold remains 0.35 m.
- Advance navigation queries before consuming their reachability state.
- Keep click-and-release destinations active; no held button or repeated clicks.
- Add real viewport mouse press/release regression tests at the default spawn,
  on the platform, and walking off it onto wilderness ground.
- Run gameplay assertions in the exported Windows executable, not just an
  exit-code-only launch check. Require the pass summary and no runtime errors.

## Play test
Extract the entire M1.1 ZIP into a NEW folder, close the old executable, and
run PrimalboundWorld.exe. The HUD must read "M1.1 movement hotfix".
Click a point several steps away on the outpost floor once, then release.
The explorer should walk to it and stop. Click the forest ground beyond the
platform next. Confirm the raptor follows and the fern can still be gathered.
The executable is unsigned. No engine installation is required.

## Scope
Offline Milestone 1 only. Inventory is still session-only; save/load is not
implemented yet. No browser-game branch, Render service, account database,
live economy or player saves are changed by this patch.
The flat navigation mesh is still a prototype: obstacle-aware baked navigation
and full platform re-entry/ramp handling need a later milestone.
