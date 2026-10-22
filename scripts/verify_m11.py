#!/usr/bin/env python3
"""Run the source regression suites; fail on engine errors as well as exit codes."""
from __future__ import annotations
import argparse
import os
from pathlib import Path
import subprocess
import sys

CHECKS = [
    ('settlement-test', '[Primalbound World] SETTLEMENT PASS:', 180),
    ('settlement-reload', '[Primalbound World] SETTLEMENT PERSISTENCE PASS:', 90),
    ('homestead-test', '[Primalbound World] HOMESTEAD PASS:', 180),
    ('homestead-reload', '[Primalbound World] HOMESTEAD PERSISTENCE PASS:', 90),
    ('wasd-test', '[Primalbound World] WASD PASS:', 90),
    ('riding-test', '[Primalbound World] RIDING PASS:', 180),
    ('riding-reload', '[Primalbound World] RIDING PERSISTENCE PASS:', 90),
    ('squad-test', '[Primalbound World] SQUAD PASS:', 100),
    ('squad-reload', '[Primalbound World] SQUAD PERSISTENCE PASS:', 90),
    ('gear-test', '[Primalbound World] GEAR PASS:', 180),
    ('gear-reload', '[Primalbound World] GEAR PERSISTENCE PASS:', 90),
    ('self-test', '[Primalbound World] PASS:', 180),
    ('verify-persistence', '[Primalbound World] PERSISTENCE PASS:', 60),
    ('presentation-test', '[Primalbound World] PRESENTATION PASS:', 180),
    ('frontier-test', '[Primalbound World] FRONTIER PASS:', 180),
    ('frontier-reload', '[Primalbound World] FRONTIER PERSISTENCE PASS:', 60),
    ('sanctuary-test', '[Primalbound World] SANCTUARY PASS:', 180),
    ('sanctuary-reload', '[Primalbound World] SANCTUARY PERSISTENCE PASS:', 60),
    ('expedition-test', '[Primalbound World] EXPEDITION PASS:', 360),
    ('expedition-reload', '[Primalbound World] EXPEDITION PERSISTENCE PASS:', 90),
    ('expedition-travel-test', '[Primalbound World] EXPEDITION TRAVEL PASS:', 180),
]

def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument('--godot', default='godot')
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    report = root / 'reports'
    report.mkdir(exist_ok=True)
    env = dict(os.environ, GODOT_SILENCE_ROOT_WARNING='1')
    commands = [('import', ['--editor', '--quit'], '', 150)]
    commands += [(name, ['--fixed-fps', '60', '--', '--' + name], marker, limit)
                 for name, marker, limit in CHECKS]
    for name, flags, marker, limit in commands:
        command = [args.godot, '--headless', '--path', str(root), *flags]
        try:
            result = subprocess.run(command, cwd=root, env=env, stdout=subprocess.PIPE,
                                    stderr=subprocess.STDOUT, timeout=limit, text=True,
                                    encoding='utf-8', errors='replace', check=False)
        except (OSError, subprocess.TimeoutExpired) as exc:
            print(f'FAIL {name}: {exc}', file=sys.stderr)
            return 1
        (report / f'{name}.log').write_text(result.stdout, encoding='utf-8')
        bad = result.returncode != 0 or any(token in result.stdout for token in
                                          ('SCRIPT ERROR:', 'ERROR:', 'FAIL:'))
        if marker and marker not in result.stdout:
            bad = True
        if bad:
            print(result.stdout, file=sys.stderr)
            print(f'FAIL {name} (exit {result.returncode})', file=sys.stderr)
            return 1
        summaries = [line for line in result.stdout.splitlines() if '[Primalbound World]' in line]
        print('\n'.join(summaries) or 'PASS import', flush=True)
    print('All source suites and separate-process persistence checks passed.', flush=True)
    return 0

if __name__ == '__main__':
    raise SystemExit(main())
