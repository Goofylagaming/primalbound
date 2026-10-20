# Primalbound automated builds — spare Windows laptop

This is the one-time setup to make the spare laptop our build worker. AI can prepare source, inspect GitHub Actions logs, and make fixes; Unreal must be installed on a Windows machine for native builds.

## Recommended machine
- Windows 11 x64; 32 GB RAM preferred (16 GB for smaller compile jobs).
- Fast SSD; aim for 150-250 GB free for Unreal Engine, tools, project, caches and package output.
- Dedicated GPU recommended for Editor/playtesting. Headless source builds may not need a fast GPU.
- Plug into power, configure Windows never to sleep while on AC, stable internet.

## One-time installations
1. Install Epic Games Launcher and Unreal Engine **5.8**, matching `Primalbound.uproject` EngineAssociation.
2. Install Visual Studio 2022 **17.14 or later** with **Game development with C++**, the Windows SDK and relevant C++ toolchain components (or Visual Studio 2026, supported by UE 5.8).
3. Install Git for Windows. Consider Git LFS before adding 3D assets.
4. Set a system environment variable named `UE_ROOT` to the actual installed Unreal root, e.g. `C:\Program Files\Epic Games\UE_5.8`.
5. Prefer a Windows account dedicated to builds with ordinary permissions. Keep personal documents/secrets off the runner.

## Connect GitHub Actions once
- Open https://github.com/Goofylagaming/primalbound/settings/actions/runners
- Select **New self-hosted runner** > **Windows** > **x64**.
- Follow GitHub's current commands to download and configure the runner in e.g. `C:\actions-runner`.
- During setup, add the extra label `primalbound-unreal`. Default labels `self-hosted`, `Windows`, and `X64` are added automatically.
- Choose to run as a Windows service, so it can reconnect after a restart. Use an elevated PowerShell during configuration if installing a service.
- Registration tokens are short-lived. Never commit or send tokens in chat.
- In GitHub Settings > Actions > Runners, verify your laptop says **Idle**. The custom label **primalbound-unreal** is essential because the job selects it.
- For safety, keep the repository private and use a dedicated build account with limited permissions; self-hosted runners execute repository code on the laptop.

## Start an automated compile
- Open https://github.com/Goofylagaming/primalbound/actions/workflows/primalbound-unreal-build.yml
- First select **Run workflow** > **Check laptop**. It produces a diagnostic report containing RAM, CPU, graphics, disk capacity and whether Unreal/Git are installed. The check works before installing Unreal, but needs the GitHub runner connected.
- After installing Unreal and Visual Studio, select **Run workflow** > **Compile**. It queues a real Unreal C++ build on your laptop.
- If it fails, download the action's `Primalbound-Unreal-build-logs` artifact and/or inspect the job logs. AI can read the failure via the GitHub connector and propose fixes.
- `Package` is intentionally blocked until an actual playable `.umap` level is committed.
- Later, once compiling reliably, we can run builds on trusted main-branch pushes automatically. Do **not** enable PR-triggered jobs on this personal machine.

## How the developer workflow works
1. AI edits the repository.
2. A trusted workflow dispatch triggers Unreal's Build.bat.
3. The laptop compiles and returns status/logs to GitHub.
4. AI reads errors, fixes source, and triggers another build with the user's permission.
5. After maps and original meshes are added, RunUAT BuildCookRun produces a Windows package.

Important: we have not verified an Unreal 5.8 native compile yet. The existing project has no real 3D content committed. Browser and Unreal versions are separate apps sharing a versioned public campaign manifest; cloud player save/account sync is not yet implemented.
