# M35 performance, access and Journal playtest

## Release contract

- Start from verified M34 commit `2b6a32342428ab24d0f0e086269471b928da5333`.
- M35 keeps the existing campaign progress schema 330. Desktop preferences are stored separately in `user://m35_preferences.json`.
- The M35 settings test uses a separate profile and reloads saved display and accessibility choices in a second process.
- M35 source and packaged Windows verification both include every M34 and earlier regression suite.

## Windows performance targets

These are user-selectable targets, not measurements from a specific PC. Check them on a low-spec machine and a common 1080p machine before release:

| Preset | Render scale | Frame time target | Frame cap | Static-memory budget | Effect budget |
| --- | ---: | ---: | ---: | ---: | --- |
| Low | 72% | 33.3 ms | 30 FPS | 512 MiB | Nonessential projectile mesh and light hidden; shadows disabled |
| Balanced | 88% | 16.7 ms | 60 FPS | 768 MiB | Standard effects and model detail |
| High | 100% | 8.3 ms | 120 FPS | 1 GiB | Full effects and 2× MSAA where supported |

The M35 low-preset startup smoke checks scene readiness under 10 seconds and Godot static memory under 512 MiB. The projectile pools retain at most 48 magic projectiles, 48 ranged projectiles, and 48 floating damage labels. Imported raptor and tyrannosaur models load in the background while their procedural fallbacks stay visible; a failed optional model leaves the fallback and campaign save intact. Journal detail screens are generated only when opened, map layouts are generated only for visited regions, and creature previews are created on demand. Frame-time targets still depend on the Windows PC's CPU, GPU and drivers.

## Manual checks

1. Open **Graphics & Accessibility** from Escape. Change presets, window mode, resolution and frame cap. Restart the game and confirm the selected values persist.
2. Increase HUD and text size. Confirm settings labels and existing game screens stay legible at 1280×720 and 1920×1080.
3. Toggle captions, camera shake, damage flash and screen-effect strength. Trigger a combat hit and event cues; muted sound must not hide visual warnings.
4. Open the Explorer Journal with J and check its eight links: Creatures, Regions, Guardians, Fossils, Expeditions, Lineages, Research and Trophies. Confirm the Journal does not dispatch, claim or spend resources.
5. Let an existing optional timer finish. Confirm a new ready notice appears once, old ready items do not spam on load, and the Journal still lists all outstanding items.
6. Use **Play Current Version** in the launcher and confirm it enters the current milestone scene. Use the updater's **Update & Play** and confirm it still starts the verified build directly.
7. At low graphics settings, fire multiple ranged and magic projectiles and review floating damage text. Confirm pools reuse objects, never exceed their caps, and hits/rewards remain unchanged.
8. Run all source suites, export Windows, run the packaged suite, and finalize the archive from the exact release commit.
