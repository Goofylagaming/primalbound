# SC04 — packaged verification and keyboard acceptance

Private continuation of SC01–SC03; not a public release. No new rewards, account sync, save migration or balance changes.

## Changes

The exported Windows game disallows engine scene-path overrides. The previous targeted verifier passed a `.tscn` argument and stopped before the new feature checks could run, even though the inherited source and packaged suites completed. Source and exported tests now use the same bootstrap entry with two fixed user flags: `--shared-world-integration` and `--shared-world-ui`. The reload flag is passed after the same internal integration entry. The game accepts no arbitrary resource path through this route.

The new routes require a disposable profile environment and verify that Godot's actual user directory is inside `PB_SHARED_WORLD_TEST_ROOT`. The Python runner creates a fresh temporary profile root per invocation, shares it only between integration and its reload, and uses a different profile for UI tests. Exported tests run from an empty working directory, with no `--path`, `--script` or scene override. Engine restrictions and production save validators are unchanged.

The runner removes its previous success report before a new attempt, records the exact Git revision and executable hash, preserves timeout output, and rejects missing, zero-count, incomplete or duplicate completion markers. Errors and nonzero exits always override a success message. Seventeen offline Python regressions cover these rules and the original launch failure.

Field Guide/reference/planner/review scroll containers now follow keyboard focus. Acceptance tests send actual Enter, Tab and Escape events, review/cancel without spending, verify pause/resume behavior, and inspect clipping around focused buttons. They deliberately disable viewport stretching only inside the test process, then assert real logical sizes of 1280x720 and 960x600. Captured image dimensions must match those sizes; a scaled 1280x720 render cannot count as a 960x600 layout pass.

## Verification commands

```sh
python -m unittest discover -s tests -p 'test_shared_world_verify.py' -v
python tools/shared_world_verify.py --godot <PINNED_GODOT_CONSOLE_EXE>
python tools/shared_world_verify.py --capture --godot <PINNED_GODOT_CONSOLE_EXE>
python tools/shared_world_verify.py --packaged --godot build/PrimalboundWorld.exe
```

The first command passed 17/17 in the authoring container; native Godot is not installed there. CI must supply actual source, graphical and packaged results for the exact new commit. No native pass is implied by adding test code. Prior SC02/03 test results do not certify a later revision.

The existing full inherited source and packaged verifiers remain unchanged. Public promotion still requires all current-commit checks, inspection of the captured interfaces, release numbering/notes and the existing verified publisher. This branch does not publish, merge or announce itself.
