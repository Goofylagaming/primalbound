#!/usr/bin/env python3
"""Verify SC02/03 against the real World game, in an isolated profile directory."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--godot", required=True)
    parser.add_argument("--packaged", action="store_true")
    parser.add_argument("--capture", action="store_true")
    args = parser.parse_args()
    executable = Path(args.godot).resolve()
    if not executable.is_file():
        raise RuntimeError("Godot/Windows executable is missing; no tests were run")
    kind = "windows" if args.packaged else "source"
    report = ROOT / "reports" / "shared-world" / kind
    report.mkdir(parents=True, exist_ok=True)
    profile = ROOT / "build" / ("shared-world-profile-" + kind)
    profile.mkdir(parents=True, exist_ok=True)
    clean_cwd = ROOT / "build" / "shared-world-packaged-cwd"
    clean_cwd.mkdir(parents=True, exist_ok=True)
    env = dict(os.environ, APPDATA=str(profile), LOCALAPPDATA=str(profile), XDG_DATA_HOME=str(profile), XDG_CONFIG_HOME=str(profile), GODOT_SILENCE_ROOT_WARNING="1")
    common = [str(executable)] + ([] if args.capture else ["--headless"])
    if not args.packaged:
        common += ["--path", str(ROOT)]
    common += ["--audio-driver", "Dummy", "--fixed-fps", "60"]
    commands: list[tuple[str, list[str], str]] = []
    if not args.packaged:
        commands.append(("import", [str(executable), "--headless", "--path", str(ROOT), "--editor", "--quit"], ""))
    scene = "res://tests/shared_world_integration.tscn"
    commands.append(("integration", common + [scene] + (["--", "--sc-capture"] if args.capture else []), "SC02_WORLD PASS:"))
    commands.append(("profile-reload", common + [scene, "--", "--sc-reload"], "SC02_RELOAD PASS:"))
    for name, command, marker in commands:
        result = subprocess.run(command, cwd=clean_cwd if args.packaged else ROOT, env=env, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=420)
        output = result.stdout + result.stderr
        (report / (name + ".log")).write_text(output, encoding="utf-8")
        print(output, flush=True)
        if result.returncode or (marker and marker not in output) or any(error in output for error in ("SCRIPT ERROR:", "Parse Error:", "FAIL:", "ERROR:")):
            raise RuntimeError(f"{name} failed; exit {result.returncode}. See the complete log, not a partial success marker.")
    commit = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip()
    metadata = {"commit": commit, "packaged": args.packaged, "executable_sha256": hashlib.sha256(executable.read_bytes()).hexdigest(), "checks": [name for name, _, _ in commands], "campaign_schema": 330, "capture_requested": args.capture}
    (report / "verification.json").write_text(json.dumps(metadata, indent=2) + "\n", encoding="utf-8")
    print("SC02/03 targeted verification complete / " + kind, flush=True)
    return 0


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    try:
        raise SystemExit(main())
    except (RuntimeError, OSError, subprocess.SubprocessError) as error:
        print("FAIL: " + str(error), file=sys.stderr, flush=True)
        raise SystemExit(1)
