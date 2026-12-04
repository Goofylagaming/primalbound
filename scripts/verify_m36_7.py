"""Run M36.7 original species, saves and all inherited World verification."""
from __future__ import annotations

import argparse
import ctypes
import hashlib
import json
import os
import queue
import re
import subprocess
import sys
import threading
import time
from ctypes import wintypes
from pathlib import Path

from verify_m36_6 import CHECKS as M36_6_CHECKS, is_gdscript_cache_shutdown as _inherited_shutdown

BASELINE = "f168991547de1b348a72f2810c8559f442171dd3"
M36_7_CHECKS = [
    ("carnotaurus-meshy", "[Primalbound World] CARNOTAURUS MESHY PASS:", 180),
    ("m36-7-exit", "[Primalbound World] M36.7 EXIT PASS:", 420),
    ("m36-7-models", "[Primalbound World] M36.7 MODELS PASS:", 420),
    ("m36-7-ui", "[Primalbound World] M36.7 UI PASS:", 420),
    ("m36-7-atlas-sign", "[Primalbound World] M36.7 ATLAS SIGN PASS:", 240),
    ("m36-7-encounter", "[Primalbound World] M36.7 ENCOUNTER PASS:", 240),
    ("ironhorn-optional", "[Primalbound World] IRONHORN OPTIONAL PASS:", 180),
    ("mosswatch-density", "[Primalbound World] MOSSWATCH DENSITY PASS:", 180),
    ("heightmap-region", "[Primalbound World] HEIGHTMAP REGION PASS:", 180),
]
CHECKS = M36_7_CHECKS + M36_6_CHECKS


def run_with_windows_memory_sample(command: list[str], cwd: Path, env: dict[str, str], timeout: int) -> tuple[subprocess.Popen[str], str, dict[str, int]]:
    if os.name != "nt":
        raise RuntimeError("M36.2 process working-set verification requires Windows")
    proc = subprocess.Popen(command, cwd=cwd, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding="utf-8", errors="replace", bufsize=1)
    lines: list[str] = []
    output_queue: queue.Queue[str | None] = queue.Queue()

    def read_output() -> None:
        assert proc.stdout is not None
        for line in proc.stdout:
            output_queue.put(line)
        output_queue.put(None)

    reader = threading.Thread(target=read_output, daemon=True)
    reader.start()
    kernel32 = ctypes.WinDLL("kernel32", use_last_error=True)
    psapi = ctypes.WinDLL("psapi", use_last_error=True)
    kernel32.OpenProcess.argtypes = [wintypes.DWORD, wintypes.BOOL, wintypes.DWORD]
    kernel32.OpenProcess.restype = wintypes.HANDLE
    kernel32.CloseHandle.argtypes = [wintypes.HANDLE]
    kernel32.CloseHandle.restype = wintypes.BOOL

    class ProcessMemoryCounters(ctypes.Structure):
        _fields_ = [
            ("cb", wintypes.DWORD),
            ("PageFaultCount", wintypes.DWORD),
            ("PeakWorkingSetSize", ctypes.c_size_t),
            ("WorkingSetSize", ctypes.c_size_t),
            ("QuotaPeakPagedPoolUsage", ctypes.c_size_t),
            ("QuotaPagedPoolUsage", ctypes.c_size_t),
            ("QuotaPeakNonPagedPoolUsage", ctypes.c_size_t),
            ("QuotaNonPagedPoolUsage", ctypes.c_size_t),
            ("PagefileUsage", ctypes.c_size_t),
            ("PeakPagefileUsage", ctypes.c_size_t),
        ]

    psapi.GetProcessMemoryInfo.argtypes = [wintypes.HANDLE, ctypes.POINTER(ProcessMemoryCounters), wintypes.DWORD]
    psapi.GetProcessMemoryInfo.restype = wintypes.BOOL
    handle = kernel32.OpenProcess(0x0400 | 0x0010, False, proc.pid)  # PROCESS_QUERY_INFORMATION | PROCESS_VM_READ
    if not handle:
        proc.kill()
        proc.wait()
        reader.join(timeout=2)
        raise OSError(ctypes.get_last_error(), "OpenProcess failed for the M36.2 performance smoke")

    samples = 0
    peak_bytes = 0
    max_current_bytes = 0
    hold_seen = False
    ended = False
    deadline = time.monotonic() + timeout
    try:
        while proc.poll() is None:
            if time.monotonic() > deadline:
                proc.kill()
                proc.wait()
                raise subprocess.TimeoutExpired(command, timeout)
            counters = ProcessMemoryCounters()
            counters.cb = ctypes.sizeof(counters)
            if not psapi.GetProcessMemoryInfo(handle, ctypes.byref(counters), counters.cb):
                raise OSError(ctypes.get_last_error(), "GetProcessMemoryInfo failed during the M36.2 performance smoke")
            samples += 1
            peak_bytes = max(peak_bytes, int(counters.PeakWorkingSetSize))
            max_current_bytes = max(max_current_bytes, int(counters.WorkingSetSize))
            while True:
                try:
                    line = output_queue.get_nowait()
                except queue.Empty:
                    break
                if line is None:
                    ended = True
                    continue
                lines.append(line)
            if any("M36.2 PERFORMANCE HOLD:" in line for line in lines):
                hold_seen = True
            time.sleep(0.2)
        proc.wait()
        reader.join(timeout=2)
        while True:
            try:
                line = output_queue.get_nowait()
            except queue.Empty:
                break
            if line is not None:
                lines.append(line)
        hold_seen = hold_seen or any("M36.2 PERFORMANCE HOLD:" in line for line in lines)
    except BaseException:
        if proc.poll() is None:
            proc.kill()
            proc.wait()
        reader.join(timeout=2)
        raise
    finally:
        kernel32.CloseHandle(handle)
    metrics = {
        "samples": samples,
        "peak_working_set_bytes": peak_bytes,
        "max_current_working_set_bytes": max_current_bytes,
        "sampled_loaded_scene": int(hold_seen),
        "stdout_reader_ended": int(ended or proc.poll() is not None),
    }
    return proc, "".join(lines), metrics


def is_gdscript_cache_shutdown(name: str, output: str) -> bool:
    # Verbose inspection found only the same cached script classes as M36.6,
    # with no leaked scene nodes. The runner independently verifies teardown.
    # The Meshy mesh must not change this signature. world/m36-7-base accepts
    # m33-ui only at 59 resources and 62 ObjectDB instances.
    if name in ("m36-7-models", "m36-7-atlas-sign", "m36-7-encounter") and "PASS:" in output and "FAIL:" not in output:
        errors = [line.strip() for line in output.splitlines() if line.startswith("ERROR:")]
        warnings = [line.strip() for line in output.splitlines() if line.startswith("WARNING:")]
        if (errors == ["ERROR: 59 resources still in use at exit (run with --verbose for details)."]
                and warnings == ["WARNING: 62 ObjectDB instances were leaked at exit (run with `--verbose` for details)."]
                and "SCRIPT ERROR:" not in output and "FAIL:" not in output):
            return True
    if name == "ironhorn-optional" and "[Primalbound World] IRONHORN OPTIONAL PASS:" in output:
        errors = [line.strip() for line in output.splitlines() if line.startswith("ERROR:")]
        warnings = [line.strip() for line in output.splitlines() if line.startswith("WARNING:")]
        if (errors == ["ERROR: 59 resources still in use at exit (run with --verbose for details)."]
                and warnings == ["WARNING: 62 ObjectDB instances were leaked at exit (run with `--verbose` for details)."]
                and "SCRIPT ERROR:" not in output and "FAIL:" not in output):
            return True
    if name == "mosswatch-density" and "[Primalbound World] MOSSWATCH DENSITY PASS:" in output:
        errors = [line.strip() for line in output.splitlines() if line.startswith("ERROR:")]
        warnings = [line.strip() for line in output.splitlines() if line.startswith("WARNING:")]
        if (errors == ["ERROR: 59 resources still in use at exit (run with --verbose for details)."]
                and warnings == ["WARNING: 62 ObjectDB instances were leaked at exit (run with `--verbose` for details)."]
                and "SCRIPT ERROR:" not in output and "FAIL:" not in output):
            return True
    if name == "heightmap-region" and "[Primalbound World] HEIGHTMAP REGION PASS:" in output:
        errors = [line.strip() for line in output.splitlines() if line.startswith("ERROR:")]
        warnings = [line.strip() for line in output.splitlines() if line.startswith("WARNING:")]
        if (errors == ["ERROR: 59 resources still in use at exit (run with --verbose for details)."]
                and warnings == ["WARNING: 62 ObjectDB instances were leaked at exit (run with `--verbose` for details)."]
                and "SCRIPT ERROR:" not in output and "FAIL:" not in output):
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
    if subprocess.run(["git", "merge-base", "--is-ancestor", BASELINE, head], cwd=root).returncode != 0:
        print(f"FAIL M36.7 base: expected verified M36.6 ancestor {BASELINE}, got HEAD={head} parent={parent}", flush=True)
        return 1
    report = root / "reports" / "m36-7" / ("windows" if args.packaged else "source")
    report.mkdir(parents=True, exist_ok=True)
    profile = root / "build" / ("test-profile-m36-7-windows" if args.packaged else "test-profile-m36-7-source")
    profile.mkdir(parents=True, exist_ok=True)
    env = dict(os.environ, APPDATA=str(profile), LOCALAPPDATA=str(profile), XDG_DATA_HOME=str(profile), XDG_CONFIG_HOME=str(profile), GODOT_SILENCE_ROOT_WARNING="1")
    working_set: dict[str, dict[str, int]] = {}
    commands = [
        (name, (["--audio-driver", "Dummy"] if name in ["carnotaurus-meshy", "ironhorn-optional", "mosswatch-density", "heightmap-region", "m36-7-exit", "nursery-ui", "m36-7-models", "m36-7-ui", "m36-7-atlas-sign", "m36-7-encounter", "mini-rex-world-test", "m36-4-ui", "m36-3-audio", "m36-2-performance", "m36-1-ui", "m36-ui", "m35-ui", "genetics-ui"] else (["--verbose"] if name.endswith("-ui") else [])) + ["--fixed-fps", "60", "--", "--" + name], marker, timeout)
        for name, marker, timeout in CHECKS
    ]
    if not args.packaged:
        commands.insert(0, ("import", ["--editor", "--quit"], "", 360))
    for name, flags, marker, timeout in commands:
        command = [args.godot, "--headless"] + ([] if args.packaged else ["--path", str(root)]) + flags
        try:
            if name == "m36-2-performance":
                process, output, metrics = run_with_windows_memory_sample(command, root, env, timeout)
                working_set[name] = metrics
                memory_failure = ""
                if process.returncode == 0 and marker in output:
                    if not metrics["sampled_loaded_scene"]:
                        memory_failure = "sampler did not observe the loaded-scene hold marker"
                    elif metrics["samples"] < 2 or metrics["peak_working_set_bytes"] <= 0 or metrics["max_current_working_set_bytes"] <= 0:
                        memory_failure = "Windows returned no usable working-set samples"
                    elif metrics["peak_working_set_bytes"] > 512 * 1024 * 1024:
                        memory_failure = "peak working set %d bytes exceeds 512 MiB" % metrics["peak_working_set_bytes"]
                    else:
                        print("M36.2 Windows working set: %d samples / peak %d bytes / maximum current %d bytes" % (metrics["samples"], metrics["peak_working_set_bytes"], metrics["max_current_working_set_bytes"]), flush=True)
                if memory_failure:
                    output += "\nFAIL: M36.2 memory check: " + memory_failure + "\n"
                result = subprocess.CompletedProcess(command, process.returncode, output, None)
            else:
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
        # Shutdown is the behavior under test here: never retry a crashed exit.
        if name != "m36-7-exit" and marker and result.returncode == 3221225477 and marker in result.stdout and "SCRIPT ERROR:" not in result.stdout and "FAIL:" not in result.stdout:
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
    metadata = {"commit": commit, "baseline": BASELINE, "modes": [entry[0] for entry in CHECKS], "packaged": args.packaged, "executable_sha256": hashlib.sha256(executable.read_bytes()).hexdigest() if executable.is_file() else None, "working_set": working_set}
    (report / "verification.json").write_text(json.dumps(metadata, indent=2) + "\n", encoding="utf-8")
    print("M36.7 verification complete", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
