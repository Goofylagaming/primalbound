"""Export and package M32; require source and packaged Windows suites to match HEAD."""
from __future__ import annotations
import argparse, hashlib, json, os, re, shutil, subprocess, zipfile
from pathlib import Path
from verify_m32 import CHECKS, is_gdscript_cache_shutdown

ROOT = Path(__file__).resolve().parents[1]
BUILD = ROOT / 'build'
REPORTS = ROOT / 'reports' / 'm32'
BASELINE = '9b481d2b4fd14ae24bdf0f3127d8a9da145c49e4'

def release_number() -> str:
    match = re.search(r'^config/version="0\.(\d+)\.(\d+)"$', (ROOT / 'project.godot').read_text(encoding='utf-8'), re.M)
    if not match: raise RuntimeError('Expected a 0.<milestone>.<update> project version')
    milestone, update = map(int, match.groups())
    return str(milestone) if update == 0 else f'{milestone}-{update}'

def export_only_reports_engine_shutdown_cache(output: str) -> bool:
    errors = [line.strip() for line in output.splitlines() if line.startswith('ERROR:')]
    if not errors:
        return True
    savepack_done = re.search(r'\[\s*DONE\s*\].*savepack', output)
    if not savepack_done:
        return False
    expected_allocator_errors = {
        'ERROR: Pages in use exist at exit in PagedAllocator: N12VariantPools12BucketMediumE',
        'ERROR: Pages in use exist at exit in PagedAllocator: N12VariantPools11BucketSmallE',
    }
    resource_errors = [line for line in errors if re.fullmatch(r'ERROR: \d+ resources still in use at exit \(run with --verbose for details\)\.', line)]
    allocator_errors = [line for line in errors if line in expected_allocator_errors]
    return (
        len(errors) == 3
        and len(resource_errors) == 1
        and set(allocator_errors) == expected_allocator_errors
        and all(output.find(line) > savepack_done.start() for line in errors)
    )

def run(command: list[str], name: str, env: dict[str, str]) -> None:
    result = subprocess.run(command, cwd=ROOT, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding='utf-8', errors='replace', timeout=600)
    (REPORTS / (name + '.log')).write_text(result.stdout, encoding='utf-8')
    if name == 'export':
        savepack_done = re.search(r'\[\s*DONE\s*\].*savepack', result.stdout) is not None
        executable = BUILD / 'PrimalboundWorld.exe'
        if not export_only_reports_engine_shutdown_cache(result.stdout) or not savepack_done or not executable.exists() or executable.stat().st_size < 1000000: raise RuntimeError(name + ' failed: ' + result.stdout)
        if 'ERROR:' in result.stdout: print('Export savepack and executable completed; packaged verification will validate the Windows build after Godot shutdown-cache diagnostics.')
    elif result.returncode or 'ERROR:' in result.stdout: raise RuntimeError(name + ' failed: ' + result.stdout)

def verify_reports(kind: str) -> list[str]:
    summaries: list[str] = []
    for name, marker, _timeout in CHECKS:
        output = (REPORTS / kind / (name + '.log')).read_text(encoding='utf-8')
        errors = [line for line in output.splitlines() if line.startswith('ERROR:')]
        shutdown_cache = is_gdscript_cache_shutdown(name, output)
        if marker not in output or 'FAIL:' in output or 'SCRIPT ERROR:' in output or (errors and not shutdown_cache): raise RuntimeError('Missing/failed ' + kind + ' verification: ' + name)
        summaries.extend(line for line in output.splitlines() if '[Primalbound World]' in line and 'PASS:' in line)
    return summaries

def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--godot', default='godot')
    parser.add_argument('--templates', type=Path)
    parser.add_argument('--finalize', action='store_true')
    args = parser.parse_args()
    number = release_number(); display = number.replace('-', '.')
    BUILD.mkdir(exist_ok=True); REPORTS.mkdir(parents=True, exist_ok=True)
    summaries = verify_reports('source')
    if args.finalize: summaries += verify_reports('windows')
    commit = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip()
    if subprocess.check_output(['git', 'status', '--porcelain', '--untracked-files=normal'], cwd=ROOT, text=True).strip(): raise RuntimeError('Commit source changes before packaging')
    source_meta = json.loads((REPORTS / 'source' / 'verification.json').read_text(encoding='utf-8'))
    if source_meta['commit'] != commit or source_meta['baseline'] != BASELINE or source_meta['modes'] != [entry[0] for entry in CHECKS]: raise RuntimeError('Source reports do not match this M32 release, baseline and full suite list')
    if not args.finalize:
        env = dict(os.environ)
        if args.templates:
            profile = BUILD / 'export-profile'; target = profile / 'Godot' / 'export_templates' / '4.7.2.stable'; target.mkdir(parents=True, exist_ok=True)
            for name in ['windows_release_x86_64.exe', 'windows_release_x86_64_console.exe', 'version.txt']: shutil.copy2(args.templates / name, target / name)
            env.update(APPDATA=str(profile), LOCALAPPDATA=str(profile))
        run([args.godot, '--headless', '--path', str(ROOT), '--script', 'res://tests/write_notices.gd'], 'notices', env)
        run([args.godot, '--headless', '--path', str(ROOT), '--export-release', 'Windows Desktop', str(BUILD / 'PrimalboundWorld.exe')], 'export', env)
    executable = BUILD / 'PrimalboundWorld.exe'; launcher = BUILD / 'PrimalboundLauncher.exe'
    if not executable.exists() or executable.stat().st_size < 1000000: raise RuntimeError('Missing Windows export')
    if not launcher.exists() or launcher.stat().st_size < 4096 or launcher.read_bytes()[:2] != b'MZ': raise RuntimeError('Missing or invalid native launcher')
    copies = {'docs/PLAYTEST_M32.md': 'PLAYTEST.txt', 'docs/ASSET_CREDITS.md': 'ASSET_CREDITS.txt', 'assets/models/KAYKIT_LICENSE.txt': 'KAYKIT_LICENSE.txt', 'assets/models/License.txt': 'QUATERNIUS_LICENSE.txt', 'assets/kaykit_dungeon/LICENSE.txt': 'KAYKIT_DUNGEON_LICENSE.txt'}
    for source, destination in copies.items(): shutil.copy2(ROOT / source, BUILD / destination)
    readme = f'''PRIMALBOUND WORLD M{display} / AUTO-UPDATER
Extract this archive once and run PrimalboundLauncher.exe.
The launcher checks the verified Stable release and offers UPDATE & PLAY. Updates are downloaded, SHA-256 verified and staged before installation.
PrimalboundWorld.exe also opens the launcher by default; --play starts the game directly.
Save files stay in the separate PrimalboundWorldPrototype user-data folder and are never replaced by updates.
M32 adds deterministic optional regional events, rare herd sightings with Living Bestiary track evidence, a player-driven Expedition Operations loop with saved pack and supply reviews, explicit base/deep extraction, permanent seeded challenge records, and a Journal readiness index. The Mosswatch Lodge and Companion Armoury explain the first Bones route and how to free a reserve crew. M32 stores event, active-run and challenge state in schema 320 at user://m32_progress.json and safely imports M31 progress without changing the source save. Events do not expire; operation rewards are awarded once after extraction. M31 explorer identity and controls, M30 facilities and shared stockpile, M29 Journey, M28 skills, M27 training, M26 growth and Prime, M25 Mutant Guardians, M24 hybrids and music, M23 breeding, M22 companions and M21 Lodge remain available.
'''
    (BUILD / 'README.txt').write_text(readme, encoding='utf-8')
    (BUILD / 'BUILD_COMMIT.txt').write_text(commit + '\n', encoding='utf-8')
    digest = hashlib.sha256(executable.read_bytes()).hexdigest(); launcher_digest = hashlib.sha256(launcher.read_bytes()).hexdigest()
    if args.finalize:
        windows_meta = json.loads((REPORTS / 'windows' / 'verification.json').read_text(encoding='utf-8'))
        if windows_meta['commit'] != commit or windows_meta['baseline'] != BASELINE or windows_meta['executable_sha256'] != digest or windows_meta['modes'] != [entry[0] for entry in CHECKS]: raise RuntimeError('Packaged Windows report does not match the release commit and executable')
    (BUILD / 'SHA256SUMS.txt').write_text(digest + '  PrimalboundWorld.exe\n' + launcher_digest + '  PrimalboundLauncher.exe\n', encoding='utf-8')
    (BUILD / 'TEST_RESULTS.txt').write_text('Commit ' + commit + '\n' + ('Source and packaged Windows verification passed.\n' if args.finalize else 'Source verification passed; packaged Windows verification pending.\n') + '\n'.join(summaries) + '\n', encoding='utf-8')
    names = ['PrimalboundWorld.exe', 'PrimalboundLauncher.exe', 'README.txt', 'PLAYTEST.txt', 'BUILD_COMMIT.txt', 'SHA256SUMS.txt', 'TEST_RESULTS.txt', 'THIRD_PARTY_NOTICES.txt', *copies.values()]
    with zipfile.ZipFile(BUILD / f'PrimalboundWorld-Windows-M{number}.zip', 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for name in dict.fromkeys(names): archive.write(BUILD / name, name)
    source_zip = f'PrimalboundWorld-M{number}-Source.zip'
    subprocess.run(['git', 'archive', '--format=zip', f'--prefix=PrimalboundWorld-M{display}/', '-o', str(BUILD / source_zip), 'HEAD'], cwd=ROOT, check=True)
    manifest = {'commit': commit, 'baseline': BASELINE, 'exe_sha256': digest, 'launcher_sha256': launcher_digest, 'source_suites': len(CHECKS), 'windows_suites': len(CHECKS) if args.finalize else 0, 'godot': '4.7.2.stable', 'artifacts': {}}
    for name in [f'PrimalboundWorld-Windows-M{number}.zip', source_zip]: manifest['artifacts'][name] = hashlib.sha256((BUILD / name).read_bytes()).hexdigest()
    (REPORTS / f'M{number}-manifest.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
    with zipfile.ZipFile(BUILD / f'PrimalboundWorld-M{number}-Verification.zip', 'w', zipfile.ZIP_DEFLATED) as archive:
        for file in REPORTS.rglob('*'):
            if file.is_file() and (file.suffix in ['.log', '.png', '.json'] or file.name == f'M{number}-manifest.json') and (file.parent.name in ['source', 'windows'] or file.name.startswith(f'M{number}-') or file.name in ['export.log', 'notices.log']): archive.write(file, str(file.relative_to(REPORTS)))
    print(f'Packaged M{display} ' + commit + (' with packaged Windows verification' if args.finalize else ' for packaged Windows verification'))

if __name__ == '__main__': main()
