# Primalbound

Unreal Engine 5 dinosaur RPG and five-vs-five auto-battler. This is the **native Unreal project**; the previous browser demo is separate.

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
