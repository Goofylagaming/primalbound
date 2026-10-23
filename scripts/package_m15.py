#!/usr/bin/env python3
"""Package the verified M15 Windows export and an exact Git source snapshot."""
from __future__ import annotations
import argparse
import hashlib
from pathlib import Path
import shutil
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parents[1]
BUILD = ROOT / 'build'
REPORTS = ROOT / 'reports'

def run(command: list[str], name: str) -> None:
    result = subprocess.run(command, cwd=ROOT, stdout=subprocess.PIPE,
                            stderr=subprocess.STDOUT, encoding='utf-8', errors='replace')
    REPORTS.mkdir(exist_ok=True)
    (REPORTS / (name + '.log')).write_text(result.stdout, encoding='utf-8')
    if result.returncode or 'ERROR:' in result.stdout:
        raise RuntimeError(f'{name} failed (exit {result.returncode}):\n{result.stdout}')


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--godot', default='godot')
    args = parser.parse_args()
    BUILD.mkdir(exist_ok=True)
    run([args.godot, '--headless', '--path', '.', '--script', 'res://tests/write_notices.gd'], 'notices')
    run([args.godot, '--headless', '--path', '.', '--export-release', 'Windows Desktop',
         'build/PrimalboundWorld.exe'], 'export')
    exe = BUILD / 'PrimalboundWorld.exe'
    if not exe.is_file() or exe.stat().st_size < 1_000_000:
        raise RuntimeError('Missing or unexpectedly small Windows executable')
    copies = {
        'docs/PLAYTEST_M15.md': 'PLAYTEST.txt',
        'docs/ASSET_CREDITS.md': 'ASSET_CREDITS.txt',
        'assets/models/KAYKIT_LICENSE.txt': 'KAYKIT_LICENSE.txt',
        'assets/models/License.txt': 'QUATERNIUS_LICENSE.txt',
        'assets/kaykit_dungeon/LICENSE.txt': 'KAYKIT_DUNGEON_LICENSE.txt',
    }
    for source, destination in copies.items():
        shutil.copy2(ROOT / source, BUILD / destination)
    commit = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip()
    (BUILD / 'BUILD_COMMIT.txt').write_text(commit + '\n', encoding='utf-8')
    (BUILD / 'SHA256SUMS.txt').write_text(hashlib.sha256(exe.read_bytes()).hexdigest() +
                                      '  PrimalboundWorld.exe\n', encoding='utf-8')
    (BUILD / 'README.txt').write_text(
        'PRIMALBOUND WORLD - M15 / STRONGHOLDS & STYLE\n\n'
        'Extract this entire ZIP into a new folder, then run PrimalboundWorld.exe.\n'
        'TAB > Tier + biome > Explore this map: all 200 maps are open for exploration.\n'
        'W/A/S/D: camera-relative movement on foot and mounted. Release to stop.\n'
        'B: local homestead / stock / caravans / specialists / defence / stronghold. J: journal. L: loot.\n'
        'F: companion menu / dismount. V: Assist/Passive. Q: skill. X: recall. E: gear.\n'
        'Approach companion: F > Attach Trail Saddle > Ride. WASD or click to move. Outdoors only.\n'
        'Campaign fights unlock in order. Touring never skips stages.\n'
        'M15 saves separately. Esc > Import M14 progress preserves the complete homestead/trade network.\n'
        'Offline, unsigned prototype. No accounts, online economy or browser-game changes.\n'
        'See PLAYTEST.txt for controls, limitations and verification scope.\n', encoding='utf-8')
    summaries: list[str] = []
    for name in ('frontier-stronghold-test', 'frontier-stronghold-reload', 'frontier-siege-test', 'frontier-siege-reload', 'frontier-trade-test', 'frontier-trade-reload', 'frontier-home-test', 'frontier-home-reload', 'settlement-test', 'settlement-reload', 'homestead-test', 'homestead-reload', 'wasd-test', 'riding-test', 'riding-reload', 'squad-test', 'squad-reload', 'gear-test', 'gear-reload', 'self-test', 'verify-persistence', 'presentation-test', 'frontier-test',
                 'frontier-reload', 'sanctuary-test', 'sanctuary-reload', 'expedition-test',
                 'expedition-reload', 'expedition-travel-test'):
        path = REPORTS / (name + '.log')
        if not path.exists():
            raise RuntimeError('Required verification report missing: ' + name)
        text = path.read_text(encoding='utf-8')
        if 'ERROR:' in text or 'FAIL:' in text:
            raise RuntimeError('Refusing to package failed verification: ' + name)
        summaries.extend(line for line in text.splitlines() if '[Primalbound World]' in line and 'PASS:' in line)
    (BUILD / 'TEST_RESULTS.txt').write_text(
        'Source verification for commit ' + commit + '\n' + '\n'.join(summaries) +
        '\n\nWindows executable tests run in a separate CI job.\n'
        'Headless checks do not establish Windows graphical performance.\n', encoding='utf-8')
    files = ['PrimalboundWorld.exe', 'README.txt', 'PLAYTEST.txt', 'BUILD_COMMIT.txt',
             'SHA256SUMS.txt', 'TEST_RESULTS.txt', 'THIRD_PARTY_NOTICES.txt', *copies.values()]
    with zipfile.ZipFile(BUILD / 'PrimalboundWorld-Windows-M15.zip', 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for name in dict.fromkeys(files):
            archive.write(BUILD / name, name)
    subprocess.run(['git', 'archive', '--format=zip', '--prefix=PrimalboundWorld-M15/',
                    '-o', str(BUILD / 'PrimalboundWorld-M15-Source.zip'), 'HEAD'], cwd=ROOT, check=True)
    print('Packaged exact commit ' + commit, flush=True)

if __name__ == '__main__':
    main()
