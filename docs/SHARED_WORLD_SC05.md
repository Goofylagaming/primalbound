# SC05 — original-style dinosaurs and live companion goals

Private continuation of SC01–SC04. This is source-stage work until the exact candidate passes native and exported Windows tests. No public release or new stable version is claimed.

## Original art direction

Keep the original `Trex.fbx` and `Velociraptor.fbx` rigs and the existing species-specific stylised procedural profiles. No model asset, collision, combat statistic, reward, species ID, growth formula or save format is replaced. Matching style does not mean identical meshes or identical skeletal animations: every dinosaur keeps its existing distinguishing anatomy.

Normal gameplay was already stylised by default. The remaining gap was the standalone `--pb-detailed-model-preview` argument, which could switch selected wildlife and named guardians back to realistic external models. SC05 requires exactly that flag plus the dedicated `--pb-c03-visual-test` QA mode; normal play, launchers, other tests and ambiguous combined arguments cannot enable it. The original licensed QA assets remain available only inside that isolated test scene, not as a gameplay option.

`original_creature_style.gd` names the style policy and checks original rig paths, reviewed roles, visible geometry and the absence of detailed-model replacement nodes. Native acceptance enumerates all 10,000 expedition stages, renders every registered species/hybrid/mutant role and the Austroraptor wildlife alias, checks the original rigs through streamed installation, samples every actual encounter category through the real World factory, and inspects actual companion growth/Prime and mounted visual states. Source captures produce a contact sheet of the real models, not generated concept artwork. These checks complement rather than replace human silhouette/animation review.

## Next native gameplay slice: milestone tracking

Open the existing Companion Milestone Planner, select an owned companion and choose **Track this milestone while playing**. The tracker shows its fixed target, XP remaining, progress since pinning and active-party/reserve status. It reads the same World growth thresholds as the planner. Normal gameplay remains responsible for awarding all progress; the tracker cannot award XP, spend Bones or awaken Prime.

The goal is session-only and bound to the active profile, World instance and state instance. It clears on profile/state replacement, lost ownership, changed species or a restored earlier growth/XP state. Practice is excluded. Menus hide the floating tracker. Reaching the target shows completion without auto-selecting another target or creating a second reward. The planner can replace or clear the pin. There is no new campaign field or disk write.

## Verification

The existing `tools/shared_world_verify.py` now invokes an additional fixed `--shared-world-sc05` mode in source, graphical and packaged runs. It deliberately also supplies the old preview flag to prove that it cannot override gameplay art. The mode requires a disposable profile root and at least 10,000 completed assertions; a partial marker, error or nonzero exit fails the runner. The test prints a JSON `SC05_EVIDENCE` record listing inspected visual roles and source families. Graphical runs retain `reports/shared-world/sc05/*.png`.

```sh
python -m unittest discover -s tests -p 'test_shared_world_verify.py' -v
python tools/shared_world_verify.py --godot <PINNED_GODOT_CONSOLE_EXE>
python tools/shared_world_verify.py --capture --godot <PINNED_GODOT_CONSOLE_EXE>
python tools/shared_world_verify.py --packaged --godot build/PrimalboundWorld.exe
```

The unchanged full inherited source and exported suites remain mandatory. Native visual inspection, exact numbered release notes, verified publication and availability/announcement checks remain public-release gates. SC04's green checks do not certify this new revision.

Rollback reverts the additive HUD layer, style gate, bootstrap wrapper and acceptance additions. No model replacement or save migration needs reversal. Legitimate growth and purchases still use the pre-existing schema-330 representation.
