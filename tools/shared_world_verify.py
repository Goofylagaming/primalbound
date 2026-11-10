#!/usr/bin/env python3
"""Verify Shared World features through fixed bootstrap modes in source and Windows exports."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
MODES = {
    "integration": ("--shared-world-integration", "SC02_WORLD", 50),
    "profile-reload": ("--shared-world-integration", "SC02_RELOAD", 5),
    "interface": ("--shared-world-ui", "SC02_UI", 20),
    "style-goals": ("--shared-world-sc05", "SC05_WORLD", 10000),
    "tactics": ("--shared-world-tactics", "SC06_TACTICS", 100),
}


def command_for(executable: Path, root: Path, mode: str, *, packaged: bool, capture: bool = False) -> list[str]:
    """Release templates reject scene overrides: only pass fixed user-argument test modes."""
    if mode not in MODES:
        raise ValueError("Unknown verification mode: " + mode)
    command = [str(executable)]
    if not capture:
        command.append("--headless")
    if mode == "tactics":
        # Retain exact leaked resource types if engine shutdown still fails.
        # This changes diagnostics only, not error handling or pass thresholds.
        command.append("--verbose")
    if not packaged:
        command += ["--path", str(root)]
    command += ["--audio-driver", "Dummy", "--fixed-fps", "60", "--", MODES[mode][0]]
    if mode == "style-goals":
        command.append("--pb-detailed-model-preview")
    if mode == "profile-reload":
        command.append("--sc-reload")
    elif capture:
        command.append("--sc-capture")
    return command


def isolated_environment(profile: Path) -> dict[str, str]:
    profile = profile.resolve()
    profile.mkdir(parents=True, exist_ok=True)
    return dict(os.environ, APPDATA=str(profile), LOCALAPPDATA=str(profile),
                XDG_DATA_HOME=str(profile), XDG_CONFIG_HOME=str(profile),
                PB_SHARED_WORLD_TEST_ROOT=str(profile), GODOT_SILENCE_ROOT_WARNING="1")


def validate_result(mode: str, returncode: int, output: str) -> int:
    if returncode != 0 or any(error in output for error in ("SCRIPT ERROR:", "Parse Error:", "FAIL:", "ERROR:")):
        raise RuntimeError(f"{mode} failed; exit {returncode}. See the complete log.")
    if mode == "import":
        return 0
    _, marker, minimum = MODES[mode]
    matches = re.findall(r"^" + re.escape(marker) + r" PASS: ([1-9][0-9]*) checks\s*$", output, re.MULTILINE)
    if len(matches) != 1 or int(matches[0]) < minimum:
        raise RuntimeError(f"{mode} did not produce one complete success marker with at least {minimum} checks.")
    return int(matches[0])


def as_text(value: str | bytes | None) -> str:
    return value.decode("utf-8", errors="replace") if isinstance(value, bytes) else value or ""


def run_step(mode: str, command: list[str], *, cwd: Path, env: dict[str, str], report: Path) -> int:
    try:
        # Preserve ordering: appending stderr after stdout disguises runtime
        # errors as shutdown errors. The result gate remains equally strict.
        result = subprocess.run(command, cwd=cwd, env=env, stdout=subprocess.PIPE,
                                stderr=subprocess.STDOUT, text=True,
                                encoding="utf-8", errors="replace", timeout=420, check=False)
    except subprocess.TimeoutExpired as error:
        output = as_text(error.stdout) + as_text(error.stderr) + "\nFAIL: verification timed out\n"
        (report / (mode + ".log")).write_text(output, encoding="utf-8")
        raise RuntimeError(mode + " timed out; partial output retained, no pass recorded") from error
    output = as_text(result.stdout) + as_text(result.stderr)
    (report / (mode + ".log")).write_text(output, encoding="utf-8")
    print(output, flush=True)
    return validate_result(mode, result.returncode, output)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--godot", required=True)
    parser.add_argument("--packaged", action="store_true")
    parser.add_argument("--capture", action="store_true")
    args = parser.parse_args()
    if args.packaged and args.capture:
        raise RuntimeError("Graphical capture is a source-only review; packaged verification remains headless.")
    executable = Path(args.godot).resolve()
    kind = "windows" if args.packaged else "source-visual" if args.capture else "source"
    report = ROOT / "reports" / "shared-world" / kind
    report.mkdir(parents=True, exist_ok=True)
    success_file = report / "verification.json"
    success_file.unlink(missing_ok=True)
    if not executable.is_file():
        raise RuntimeError("Godot/Windows executable is missing; no tests were run")
    commit = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip()
    with executable.open("rb") as stream:
        executable_hash = hashlib.file_digest(stream, "sha256").hexdigest()
    build = ROOT / "build"
    build.mkdir(parents=True, exist_ok=True)
    checks: dict[str, int] = {}
    with tempfile.TemporaryDirectory(prefix="sc-world-", dir=build) as temporary:
        workspace = Path(temporary)
        clean_cwd = workspace / "empty-cwd"
        clean_cwd.mkdir()
        env = isolated_environment(workspace / "integration-profile")
        (report / "attempt.json").write_text(json.dumps({"commit": commit, "packaged": args.packaged,
            "executable_sha256": executable_hash, "profile_root": str(workspace),
            "bootstrap": "allowlisted-user-arguments"}, indent=2) + "\n", encoding="utf-8")
        if not args.packaged:
            run_step("import", [str(executable), "--headless", "--path", str(ROOT), "--editor", "--quit"],
                     cwd=ROOT, env=env, report=report)
        for mode in MODES:
            selected_env = env if mode in ("integration", "profile-reload") else isolated_environment(workspace / (mode + "-profile"))
            checks[mode] = run_step(mode, command_for(executable, ROOT, mode, packaged=args.packaged, capture=args.capture),
                                   cwd=clean_cwd if args.packaged else ROOT, env=selected_env, report=report)
    metadata = {"commit": commit, "packaged": args.packaged, "executable_sha256": executable_hash,
                "checks": checks, "campaign_schema": 330, "capture_requested": args.capture,
                "bootstrap": "allowlisted-user-arguments"}
    success_file.write_text(json.dumps(metadata, indent=2) + "\n", encoding="utf-8")
    print("Shared World targeted verification complete / " + kind, flush=True)
    return 0


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    try:
        raise SystemExit(main())
    except (RuntimeError, ValueError, OSError, subprocess.SubprocessError) as error:
        print("FAIL: " + str(error), file=sys.stderr, flush=True)
        raise SystemExit(1)
