"""Export and package M36.7; require source and packaged Windows suites to match HEAD."""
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

from verify_m36_7 import CHECKS, BASELINE, is_gdscript_cache_shutdown

ROOT = Path(__file__).resolve().parents[1]
BUILD = ROOT / "build"
REPORTS = ROOT / "reports" / "m36-7"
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
    # Godot may extract PNG/JPEG textures next to pinned generated GLBs
    # during the first import. They are build outputs, not source edits.
    # Reject EVERY tracked change and any untracked file outside this tightly
    # scoped generated-texture allowlist.
    dirty = subprocess.check_output(
        ["git", "status", "--porcelain", "--untracked-files=all"], cwd=ROOT, text=True
    ).splitlines()
    unexpected = []
    for line in dirty:
        path = line[3:].replace("\\", "/")
        parts = path.split("/")
        generated_texture = (
            line.startswith("?? ")
            and len(parts) == 4
            and parts[0:2] == ["assets", "creatures"]
            and parts[2] in ("carnotaurus", "triceratops", "allosaurus")
            and parts[3].lower().endswith((".png", ".jpg", ".jpeg", ".webp"))
        )
        if not generated_texture:
            unexpected.append(line)
    if unexpected:
        raise RuntimeError("Commit source changes before packaging: " + repr(unexpected[:20]))
    source_meta = json.loads((REPORTS / "source" / "verification.json").read_text(encoding="utf-8"))
    if source_meta["commit"] != commit or source_meta["baseline"] != BASELINE or source_meta["modes"] != [entry[0] for entry in CHECKS]:
        raise RuntimeError("Source reports do not match this M36.7 release, verified baseline and full suite list")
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
    copies = {"docs/PLAYTEST_M36_7.md": "PLAYTEST.txt", "docs/ASSET_CREDITS.md": "ASSET_CREDITS.txt", "assets/models/KAYKIT_LICENSE.txt": "KAYKIT_LICENSE.txt", "assets/models/License.txt": "QUATERNIUS_LICENSE.txt", "assets/kaykit_dungeon/LICENSE.txt": "KAYKIT_DUNGEON_LICENSE.txt"}
    for source, destination in copies.items():
        shutil.copy2(ROOT / source, BUILD / destination)
    # PB-C02: models are embedded in the Godot executable/PCK by the export.
    # Do not add loose GLBs to the strict 12-file verified updater ZIP.
    # Fail if their attribution receipts are missing from the prepared source.
    for species in ("carnotaurus", "triceratops", "allosaurus"):
        folder = ROOT / "assets" / "creatures" / species
        model_path, receipt_path = folder / "model.glb", folder / "asset-info.json"
        if not model_path.is_file() or not receipt_path.is_file():
            raise RuntimeError("PB-C02 model or attribution receipt missing: " + species)
        receipt = json.loads(receipt_path.read_text(encoding="utf-8"))
        if receipt.get("optimized", {}).get("sha256") != hashlib.sha256(model_path.read_bytes()).hexdigest():
            raise RuntimeError("PB-C02 model hash does not match attribution receipt: " + species)
        if receipt.get("optimized", {}).get("estimated_triangles", 0) > 80000:
            raise RuntimeError("PB-C02 model exceeded geometry budget: " + species)

    top_notes = (ROOT / "README.md").read_text(encoding="utf-8").split("\n---", 1)[0]
    if not top_notes.startswith(f"# Primalbound World M{display}\n"):
        raise RuntimeError("README patch notes do not match the packaged milestone")
    patch_notes = "\n".join(line for line in top_notes.splitlines() if line.startswith("- "))
    if not patch_notes:
        raise RuntimeError("Current player-facing patch notes are required")
    readme = f'''PRIMALBOUND WORLD M{display} / AUTO-UPDATER

Extract the complete ZIP into its own folder and run PrimalboundLauncher.exe.
No Godot installation is needed. Updates are optional; Play Current Version remains available.
Source build: {commit}

Changes in this patch:
{patch_notes}

WASD move / F interact / E gear / B homestead / J journal / Esc pause.
F5 saves locally; F9 loads the checkpoint. Mouse wheel changes camera zoom.
Save profiles and recovery history are stored separately from this folder.
Read PLAYTEST.txt for model coverage, controls, recovery checks and current limitations.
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
    creature_manifest = {}
    for species in ("carnotaurus", "triceratops", "allosaurus"):
        model_path = ROOT / "assets" / "creatures" / species / "model.glb"
        receipt_path = model_path.with_name("asset-info.json")
        creature_manifest[species] = {
            "model_sha256": hashlib.sha256(model_path.read_bytes()).hexdigest(),
            "receipt_sha256": hashlib.sha256(receipt_path.read_bytes()).hexdigest(),
        }
    manifest = {"commit": commit, "baseline": BASELINE, "exe_sha256": digest, "launcher_sha256": launcher_digest, "source_suites": len(CHECKS), "windows_suites": len(CHECKS) if args.finalize else 0, "godot": "4.7.2.stable", "creatures": creature_manifest, "artifacts": {}}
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
