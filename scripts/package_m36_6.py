"""Export and package M36.6; require source and packaged Windows suites to match HEAD."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import zipfile
from pathlib import Path

from verify_m36_6 import CHECKS, BASELINE, is_gdscript_cache_shutdown

ROOT = Path(__file__).resolve().parents[1]
BUILD = ROOT / "build"
REPORTS = ROOT / "reports" / "m36-6"
ANSI_ESCAPE = re.compile(r"\x1b\[[0-?]*[ -/]*[@-~]")


def release_number() -> str:
    match = re.search(r'^config/version="0\.(\d+)\.(\d+)"$', (ROOT / "project.godot").read_text(encoding="utf-8"), re.M)
    if not match:
        raise RuntimeError("Expected a 0.<milestone>.<update> project version")
    milestone, update = map(int, match.groups())
    return str(milestone) if update == 0 else f"{milestone}-{update}"


def export_only_reports_engine_shutdown_cache(output: str) -> bool:
    output = ANSI_ESCAPE.sub("", output)
    errors = [line.strip() for line in output.splitlines() if line.startswith("ERROR:")]
    savepack_done = re.search(r"\[\s*DONE\s*\].*savepack", output)
    warnings = [line.strip() for line in output.splitlines() if line.startswith("WARNING:")]
    if not savepack_done:
        return False
    if not errors and not warnings:
        return True
    expected_allocator_errors = {
        "ERROR: Pages in use exist at exit in PagedAllocator: N12VariantPools12BucketMediumE",
        "ERROR: Pages in use exist at exit in PagedAllocator: N12VariantPools11BucketSmallE",
    }
    resource_errors = [line for line in errors if re.fullmatch(r"ERROR: \d+ resources still in use at exit \(run with --verbose for details\)\.", line)]
    allocator_errors = [line for line in errors if line in expected_allocator_errors]
    expected_warnings = [line for line in warnings if re.fullmatch(r"WARNING: \d+ ObjectDB instances were leaked at exit \(run with `--verbose` for details\)\.", line)]
    return (
        len(errors) == 3
        and len(resource_errors) == 1
        and set(allocator_errors) == expected_allocator_errors
        and len(warnings) == 1
        and len(expected_warnings) == 1
        and all(output.find(line) > savepack_done.start() for line in errors + warnings)
    )


def run(command: list[str], name: str, env: dict[str, str]) -> None:
    result = subprocess.run(command, cwd=ROOT, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding="utf-8", errors="replace", timeout=600)
    (REPORTS / (name + ".log")).write_text(result.stdout, encoding="utf-8")
    if name == "export":
        plain_output = ANSI_ESCAPE.sub("", result.stdout)
        savepack_done = re.search(r"\[\s*DONE\s*\].*savepack", plain_output) is not None
        errors = [line for line in plain_output.splitlines() if line.startswith("ERROR:")]
        warnings = [line for line in plain_output.splitlines() if line.startswith("WARNING:")]
        clean_export = result.returncode == 0 and not errors and not warnings and "SCRIPT ERROR:" not in plain_output
        executable = BUILD / "PrimalboundWorld.exe"
        if not (clean_export or export_only_reports_engine_shutdown_cache(plain_output)) or not savepack_done or not executable.exists() or executable.stat().st_size < 1000000:
            raise RuntimeError(name + " failed: " + result.stdout)
        if "ERROR:" in plain_output:
            print("Export savepack and executable completed; packaged verification will validate the Windows build after Godot shutdown-cache diagnostics.")
    elif result.returncode or "ERROR:" in result.stdout:
        raise RuntimeError(name + " failed: " + result.stdout)


def verify_reports(kind: str) -> list[str]:
    summaries: list[str] = []
    for name, marker, _timeout in CHECKS:
        output = (REPORTS / kind / (name + ".log")).read_text(encoding="utf-8")
        errors = [line for line in output.splitlines() if line.startswith("ERROR:")]
        shutdown_cache = is_gdscript_cache_shutdown(name, output)
        if marker not in output or "FAIL:" in output or "SCRIPT ERROR:" in output or (errors and not shutdown_cache):
            raise RuntimeError("Missing/failed " + kind + " verification: " + name)
        summaries.extend(line for line in output.splitlines() if "[Primalbound World]" in line and "PASS:" in line)
    return summaries


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--godot", default="godot")
    parser.add_argument("--templates", type=Path)
    parser.add_argument("--finalize", action="store_true")
    args = parser.parse_args()
    number = release_number()
    display = number.replace("-", ".")
    BUILD.mkdir(exist_ok=True)
    REPORTS.mkdir(parents=True, exist_ok=True)
    summaries = verify_reports("source")
    if args.finalize:
        summaries += verify_reports("windows")
    commit = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip()
    if subprocess.check_output(["git", "status", "--porcelain", "--untracked-files=normal"], cwd=ROOT, text=True).strip():
        raise RuntimeError("Commit source changes before packaging")
    source_meta = json.loads((REPORTS / "source" / "verification.json").read_text(encoding="utf-8"))
    if source_meta["commit"] != commit or source_meta["baseline"] != BASELINE or source_meta["modes"] != [entry[0] for entry in CHECKS]:
        raise RuntimeError("Source reports do not match this M36.6 release, verified baseline and full suite list")
    if not args.finalize:
        env = dict(os.environ)
        if args.templates:
            profile = BUILD / "export-profile"
            target = profile / "Godot" / "export_templates" / "4.7.2.stable"
            target.mkdir(parents=True, exist_ok=True)
            for name in ["windows_release_x86_64.exe", "windows_release_x86_64_console.exe", "version.txt"]:
                shutil.copy2(args.templates / name, target / name)
            env.update(APPDATA=str(profile), LOCALAPPDATA=str(profile))
        run([args.godot, "--headless", "--path", str(ROOT), "--script", "res://tests/write_notices.gd"], "notices", env)
        run([args.godot, "--headless", "--path", str(ROOT), "--export-release", "Windows Desktop", str(BUILD / "PrimalboundWorld.exe")], "export", env)
    executable = BUILD / "PrimalboundWorld.exe"
    launcher = BUILD / "PrimalboundLauncher.exe"
    if not executable.exists() or executable.stat().st_size < 1000000:
        raise RuntimeError("Missing Windows export")
    if not launcher.exists() or launcher.stat().st_size < 4096 or launcher.read_bytes()[:2] != b"MZ":
        raise RuntimeError("Missing or invalid native launcher")
    copies = {"docs/PLAYTEST_M36_6.md": "PLAYTEST.txt", "docs/ASSET_CREDITS.md": "ASSET_CREDITS.txt", "assets/models/KAYKIT_LICENSE.txt": "KAYKIT_LICENSE.txt", "assets/models/License.txt": "QUATERNIUS_LICENSE.txt", "assets/kaykit_dungeon/LICENSE.txt": "KAYKIT_DUNGEON_LICENSE.txt"}
    for source, destination in copies.items():
        shutil.copy2(ROOT / source, BUILD / destination)
    readme = f'''PRIMALBOUND WORLD M{display} / AUTO-UPDATER
Extract this archive once and run PrimalboundLauncher.exe.
The launcher checks the verified Stable release and offers UPDATE & PLAY. Updates are downloaded, SHA-256 verified and staged before installation.
PrimalboundWorld.exe also opens the launcher by default; --play starts the game directly.
Save files stay in the separate PrimalboundWorldPrototype user-data folder and are never replaced by updates.
M36 keeps up to eight local profiles, each with a checksummed campaign save and up to ten recovery points. Existing schema-330 progress is imported into a new profile without modifying the original save. Export and import JSON backups; imports always create a separate profile.
Cloud sync is gated until the configured account service advertises M36 World-save support. The current service does not; play offline and keep local JSON backups.
Open the Explorer Journal for quick links to Creatures, Regions, Guardians, Fossils, Expeditions, Lineages, Research and Trophies. Quiet readiness notices appear for new optional reviews; they do not claim or spend anything.
M36.6: 19 smaller original/procedural wildlife species now appear across expedition encounters; stage rewards and bosses remain unchanged. A JSON-wire-normalized save checksum protects local saves and accepts earlier validated recovery files. No campaign schema migration. The pause-menu checkpoint and keyboard-help controls now scroll correctly instead of overlapping the game.\nM36.5: Animated Mini Rex encounters now replace the fifth normal fight in every expedition route, keeping regular stage progression, damage and rewards. A freed-node graphics-quality callback error has also been fixed. No save-schema changes.\nM36.4 adds the Rare Nest / Track Chain, Severe Storm and Rare Bestiary Sighting event families. All ten regional event families are reachable across the World map; completed events stay completed after save reload and campaign schema 330 is unchanged.
The Expedition Paused menu stays within the visible screen and scrolls to reveal lower options on smaller windows.
M36.3 adds distinct Melee, Ranged and Magic hit cues, plus cues for raising shield guard, releasing ranged shots and casting spells. Effects mute/volume and sound captions apply to the new cues.
M36.2 applies the Low graphics preset before its world-startup smoke and checks the running Windows process working set. An unavailable or zero memory reading cannot pass the 512 MiB verification limit.
The update keeps schema-330 progress, local profiles, recovery points, graphics/accessibility preferences, offline play and gated cloud sync. Existing saves are not migrated or reset.
'''
    (BUILD / "README.txt").write_text(readme, encoding="utf-8")
    (BUILD / "BUILD_COMMIT.txt").write_text(commit + "\n", encoding="utf-8")
    digest = hashlib.sha256(executable.read_bytes()).hexdigest()
    launcher_digest = hashlib.sha256(launcher.read_bytes()).hexdigest()
    if args.finalize:
        windows_meta = json.loads((REPORTS / "windows" / "verification.json").read_text(encoding="utf-8"))
        if windows_meta["commit"] != commit or windows_meta["baseline"] != BASELINE or windows_meta["executable_sha256"] != digest or windows_meta["modes"] != [entry[0] for entry in CHECKS]:
            raise RuntimeError("Packaged Windows report does not match the release commit and executable")
    (BUILD / "SHA256SUMS.txt").write_text(digest + "  PrimalboundWorld.exe\n" + launcher_digest + "  PrimalboundLauncher.exe\n", encoding="utf-8")
    (BUILD / "TEST_RESULTS.txt").write_text("Commit " + commit + "\n" + ("Source and packaged Windows verification passed.\n" if args.finalize else "Source verification passed; packaged Windows verification pending.\n") + "\n".join(summaries) + "\n", encoding="utf-8")
    names = ["PrimalboundWorld.exe", "PrimalboundLauncher.exe", "README.txt", "PLAYTEST.txt", "BUILD_COMMIT.txt", "SHA256SUMS.txt", "TEST_RESULTS.txt", "THIRD_PARTY_NOTICES.txt", *copies.values()]
    with zipfile.ZipFile(BUILD / f"PrimalboundWorld-Windows-M{number}.zip", "w", zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for name in dict.fromkeys(names):
            archive.write(BUILD / name, name)
    source_zip = f"PrimalboundWorld-M{number}-Source.zip"
    subprocess.run(["git", "archive", "--format=zip", f"--prefix=PrimalboundWorld-M{display}/", "-o", str(BUILD / source_zip), "HEAD"], cwd=ROOT, check=True)
    manifest = {"commit": commit, "baseline": BASELINE, "exe_sha256": digest, "launcher_sha256": launcher_digest, "source_suites": len(CHECKS), "windows_suites": len(CHECKS) if args.finalize else 0, "godot": "4.7.2.stable", "artifacts": {}}
    for name in [f"PrimalboundWorld-Windows-M{number}.zip", source_zip]:
        manifest["artifacts"][name] = hashlib.sha256((BUILD / name).read_bytes()).hexdigest()
    (REPORTS / f"M{number}-manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    with zipfile.ZipFile(BUILD / f"PrimalboundWorld-M{number}-Verification.zip", "w", zipfile.ZIP_DEFLATED) as archive:
        for file in REPORTS.rglob("*"):
            if file.is_file() and (file.suffix in [".log", ".png", ".json"] or file.name == f"M{number}-manifest.json") and (file.parent.name in ["source", "windows"] or file.name.startswith(f"M{number}-") or file.name in ["export.log", "notices.log"]):
                archive.write(file, str(file.relative_to(REPORTS)))
    print(f"Packaged M{display} " + commit + (" with packaged Windows verification" if args.finalize else " for packaged Windows verification"))


if __name__ == "__main__":
    main()
