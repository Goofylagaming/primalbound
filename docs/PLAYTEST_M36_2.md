# M36.2 performance verification playtest

## Release contract

- Start from verified M36.1 commit `4d60213ed09ae4a5b357e4df05fdee4d89bb51c3`.
- M36.2 changes no campaign progress, local profile data or player graphics settings.
- Full source and packaged Windows runs include the M36.2 performance smoke, M36.1 checks and all inherited World suites.

## Low-preset Windows memory smoke

The test applies the actual Low preset before loading the M35 Mosswatch scene. It checks the 30 FPS cap, reduced shadow/effect/model settings, 72% 3D render scale, schema-330 compatibility and scene readiness under ten seconds.

The scene remains loaded while the Windows verifier samples the process working set through `GetProcessMemoryInfo`. It requires a nonzero measurement and a peak at or below 512 MiB. This catches exported Godot builds where `OS.get_static_memory_usage()` reports 0 KiB; zero is no longer accepted as proof of compliance. When Godot provides a nonzero static-memory value, the in-engine test also checks the same 512 MiB ceiling.

The smoke measures a Windows headless test process on the verification runner. It does not promise a particular frame rate on every graphics card; frame time still depends on the player's hardware and drivers.

## Manual check

1. Open **Graphics & Accessibility** from Escape and select **Low**.
2. Confirm the 30 FPS cap, reduced shadows/effects/models and smaller 3D render scale apply without changing campaign progress.
3. Restart the game and confirm the user's selected graphics preset remains unchanged by the verification-only smoke.
