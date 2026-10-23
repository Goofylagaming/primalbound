# Desktop tester downloads

[Primalbound World Windows downloads](https://github.com/Goofylagaming/primalbound-downloads) are distributed separately from this private source repository. The verified Windows playtest is now available. See [publishing setup](docs/PUBLIC_DOWNLOADS.md) for the one-time credential setup and automatic verified-build publishing.

The current Godot desktop game lives on the `ai/primalbound-world-m18` milestone branch. The older Unreal README below describes the historical main-branch project.

---

# Primalbound

Unreal Engine 5 dinosaur RPG and five-vs-five auto-battler. This is the **native Unreal project**; the previous browser demo is separate.

## AI-led development and shared campaign catalog

The live browser version runs at **https://primalbound-game.floot.app**. It now reads a versioned, public read-only manifest at:

https://primalbound-game.floot.app/primalbound-manifest.json

This Unreal project has an asynchronous native `PrimalboundCampaignCatalog` actor component that fetches the SAME enemy names, stage difficulty, and rewards on launch. `PrimalboundBattleArena` owns this component; when placed in a level and run in Play mode it attempts to load the catalog and automatically plays the first stage. Any stage can be launched through `StartCampaignStage(index)` after loading.

**Status:** Native C++ changes were prepared by AI; they have not yet been compiled or run in Unreal. No skeletal 3D models, native game UI, cloud-save linkage or player authentication have been added to the native client yet. The public catalog contains no private credentials or save data.

**AI-only workflow constraint:** To reach a reliable automated Unreal release pipeline, a machine with the appropriate licensed Unreal Engine toolchain and build dependencies must be connected to CI (for example a Windows self-hosted GitHub Actions runner). After that setup, builds, test logs, corrections and artifact delivery can be managed largely automatically. GitHub-hosted Windows runners do not include Unreal Engine. Until then, use the Floot-hosted browser game for immediate playable updates.

## Getting started (Windows)
1. Install Unreal Engine 5 and Visual Studio 2022 with **Game development with C++**.
2. Clone this repository using GitHub Desktop.
3. Right-click `Primalbound.uproject` and choose **Generate Visual Studio project files** (or open it directly with Unreal Editor).
4. Open `Primalbound.uproject` and allow the editor to compile the source modules.
5. Make a new Empty Level and place an actor of class `PrimalboundBattleArena` in the level.
6. In Details, expand **Primalbound | Arena** and click **Start Sample Battle** (Call In Editor). Use the Output Log to see the turn events. You can also call `StartSampleBattle` from a Level Blueprint on BeginPlay.
7. Call `AdvanceBattleRound` for a single combat round, or set **Auto Advance** to true to run rounds automatically.

The core is intentionally asset-independent: dinosaur meshes, attack montages, audio, UI, and biome environments can be added later using Blueprints.

## First milestone
- 5 allies vs. 5 enemies
- stats, basic attacks, target selection, rounds, victory and defeat
- Ironhorn Prime upgrade example
- Blueprint-accessible combat events for UMG and animations

## Contributing
Do not commit `Binaries/`, `Intermediate/`, `Saved/`, or `DerivedDataCache/`. For large model assets use Git LFS.
The initial code is a foundation and has **not been compiled in an Unreal Editor environment yet**.
