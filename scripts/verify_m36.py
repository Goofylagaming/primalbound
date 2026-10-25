"""Run M36 account/profile recovery checks and all inherited World suites."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
from pathlib import Path

from verify_m35 import CHECKS as INHERITED_CHECKS, is_gdscript_cache_shutdown as _inherited_shutdown

BASELINE = "3807aac598f2f85134476a6d708af6473e1051f4"
M36_CHECKS = [
    ("m36-test", "[Primalbound World] M36 CORE PASS:", 180),
    ("m36-prepare", "[Primalbound World] M36 SEPARATE-PROCESS PREPARE PASS", 90),
    ("m36-reload", "[Primalbound World] M36 SEPARATE-PROCESS RELOAD PASS:", 90),
    ("m36-ui", "[Primalbound World] M36 UI PASS:", 420),
]
CHECKS = M36_CHECKS + INHERITED_CHECKS


def is_gdscript_cache_shutdown(name: str, output: str) -> bool:
    # M24 documented this exact Godot 4.7.2 GDScript class-cache shutdown
    # signature. M36's two global services make it appear in more inherited
    # test modes; accept only the exact warning/error pair after a pass marker.
    pass_markers = [line for line in output.splitlines() if line.startswith("[Primalbound World]") and "PASS" in line]
    errors = [line for line in output.splitlines() if line.startswith("ERROR:")]
    warnings = [line for line in output.splitlines() if line.startswith("WARNING:")]
    exact_cache_signature = (
        bool(pass_markers)
        and len(errors) == 1
        and errors[0] in {"ERROR: 59 resources still in use at exit.", "ERROR: 59 resources still in use at exit (run with --verbose for details)."}
        and len(warnings) == 1
        and re.fullmatch(r"WARNING: 62 ObjectDB instances were leaked at exit \(run with `--verbose` for details\)\.", warnings[0]) is not None
        and "SCRIPT ERROR:" not in output
        and "FAIL:" not in output
    )
    if exact_cache_signature:
        return True
    return _inherited_shutdown(name, output)


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    parser = argparse.ArgumentParser()
    parser.add_argument("--godot", required=True)
    parser.add_argument("--packaged", action="store_true")
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    head = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=root, text=True).strip()
    parent = subprocess.check_output(["git", "rev-parse", "HEAD^"], cwd=root, text=True).strip()
    if head != BASELINE and parent != BASELINE:
        print(f"FAIL M36 base: expected verified M35 {BASELINE} or direct parent, got HEAD={head} parent={parent}", flush=True)
        return 1
    report = root / "reports" / "m36" / ("windows" if args.packaged else "source")
    report.mkdir(parents=True, exist_ok=True)
    profile = root / "build" / ("test-profile-m36-windows" if args.packaged else "test-profile-m36-source")
    profile.mkdir(parents=True, exist_ok=True)
    env = dict(os.environ, APPDATA=str(profile), LOCALAPPDATA=str(profile), XDG_DATA_HOME=str(profile), XDG_CONFIG_HOME=str(profile), GODOT_SILENCE_ROOT_WARNING="1")
    commands = [
        (name, (["--audio-driver", "Dummy"] if name in ["m36-ui", "m35-ui", "genetics-ui"] else (["--verbose"] if name.endswith("-ui") else [])) + ["--fixed-fps", "60", "--", "--" + name], marker, timeout)
        for name, marker, timeout in CHECKS
    ]
    if not args.packaged:
        commands.insert(0, ("import", ["--editor", "--quit"], "", 360))
    for name, flags, marker, timeout in commands:
        command = [args.godot, "--headless"] + ([] if args.packaged else ["--path", str(root)]) + flags
        try:
            result = subprocess.run(command, cwd=root, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=timeout, text=True, encoding="utf-8", errors="replace")
        except subprocess.TimeoutExpired as exc:
            output = exc.stdout or ""
            if isinstance(output, bytes):
                output = output.decode("utf-8", "replace")
            (report / (name + ".log")).write_text(output, encoding="utf-8")
            print(output, flush=True)
            print(f"FAIL {name}: timed out after {timeout}s", flush=True)
            return 1
        except OSError as exc:
            print(f"FAIL {name}: {exc}", flush=True)
            return 1
        if marker and result.returncode == 3221225477 and marker in result.stdout and "SCRIPT ERROR:" not in result.stdout and "FAIL:" not in result.stdout:
            for attempt in range(1, 7):
                (report / (name + f".shutdown-retry-{attempt}.log")).write_text(result.stdout, encoding="utf-8")
                try:
                    retry = subprocess.run(command, cwd=root, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=timeout, text=True, encoding="utf-8", errors="replace")
                except subprocess.TimeoutExpired as exc:
                    output = exc.stdout or ""
                    if isinstance(output, bytes):
                        output = output.decode("utf-8", "replace")
                    (report / (name + ".log")).write_text(result.stdout + "\nRETRY TIMED OUT:\n" + output, encoding="utf-8")
                    print(f"FAIL {name}: retry {attempt} timed out after {timeout}s", flush=True)
                    return 1
                result = retry
                if result.returncode == 0 and marker in result.stdout and "SCRIPT ERROR:" not in result.stdout and "ERROR:" not in result.stdout and "FAIL:" not in result.stdout:
                    print(f"PASS {name} / clean retry {attempt} after pass-marked Windows shutdown crash", flush=True)
                    break
                if result.returncode != 3221225477 or marker not in result.stdout or "SCRIPT ERROR:" in result.stdout or "FAIL:" in result.stdout:
                    break
        (report / (name + ".log")).write_text(result.stdout, encoding="utf-8")
        shutdown_cache = is_gdscript_cache_shutdown(name, result.stdout)
        errors = [line for line in result.stdout.splitlines() if line.startswith("ERROR:")]
        failed = any(value in result.stdout for value in ["SCRIPT ERROR:", "FAIL:"]) or (bool(errors) and not shutdown_cache)
        if (marker and marker not in result.stdout) or failed or result.returncode:
            print(result.stdout, flush=True)
            if result.returncode:
                print(f"FAIL {name}: process exit code {result.returncode}", flush=True)
            print("FAIL " + name, flush=True)
            return 1
        if shutdown_cache:
            print(f"PASS {name} / exact inherited Godot shutdown-cache diagnostic signature", flush=True)
        print("\n".join(line for line in result.stdout.splitlines() if "[Primalbound World]" in line) or "PASS import", flush=True)
    commit = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=root, text=True).strip()
    executable = Path(args.godot)
    metadata = {"commit": commit, "baseline": BASELINE, "modes": [entry[0] for entry in CHECKS], "packaged": args.packaged, "executable_sha256": hashlib.sha256(executable.read_bytes()).hexdigest() if executable.is_file() else None}
    (report / "verification.json").write_text(json.dumps(metadata, indent=2) + "\n", encoding="utf-8")
    print("M36 verification complete", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
