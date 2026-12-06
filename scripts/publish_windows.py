"""Publish verified binary artifacts only; never check out a milestone branch."""
import hashlib
import base64
import io
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import zipfile
from release_gate import desktop_candidate, cadence_reason, verify_handoff

SOURCE = 'Goofylagaming/primalbound'
DEST = 'Goofylagaming/primalbound-downloads'
ASSET = 'PrimalboundWorld-Windows.zip'
UPDATE_ASSET = 'update.json'


def gh(*args, public=False, binary=False):
    env = dict(os.environ, GH_TOKEN=os.environ['DOWNLOADS_TOKEN' if public else 'SOURCE_TOKEN'])
    result = subprocess.run(['gh', *args], env=env, check=True, stdout=subprocess.PIPE)
    return result.stdout if binary else result.stdout.decode()


def api(path, public=False):
    return json.loads(gh('api', path, public=public))


def version_key(number):
    parts = str(number).split('-')
    return (int(parts[0]), int(parts[1]) if len(parts) == 2 else 0)


def display_version(number):
    return str(number).replace('-', '.')


def milestone(run):
    match = re.fullmatch(r'ai/primalbound-world-m(\d+(?:-\d+)?)', run['head_branch'] or '')
    if not match:
        return None
    number = match[1]
    if (version_key(number)[0] < 16 or run['path'] != f'.github/workflows/m{number}-ci.yml'
            or run['name'] != f'Primalbound World M{display_version(number)}'
            or run['event'] not in ('push', 'workflow_dispatch')
            or run['conclusion'] != 'success' or run['status'] != 'completed'
            or run['head_repository']['full_name'] != SOURCE):
        return None
    return number


def validate(windows, verification, number, commit):
    with zipfile.ZipFile(io.BytesIO(verification)) as z:
        manifest = json.loads(z.read(f'M{number}-manifest.json'))
    assert manifest['commit'] == commit, 'Manifest commit mismatch'
    assert manifest['source_suites'] > 0, 'No source verification'
    assert manifest['windows_suites'] == manifest['source_suites'], 'Incomplete Windows verification'
    assert manifest['artifacts'][f'PrimalboundWorld-Windows-M{number}.zip'] == hashlib.sha256(windows).hexdigest(), 'ZIP checksum mismatch'
    launcher_required = version_key(number) >= (20, 3)
    allowed = {'PrimalboundWorld.exe', 'README.txt', 'PLAYTEST.txt', 'BUILD_COMMIT.txt',
               'SHA256SUMS.txt', 'TEST_RESULTS.txt', 'THIRD_PARTY_NOTICES.txt',
               'ASSET_CREDITS.txt', 'KAYKIT_LICENSE.txt', 'QUATERNIUS_LICENSE.txt', 'KAYKIT_DUNGEON_LICENSE.txt'}
    if launcher_required:
        allowed.add('PrimalboundLauncher.exe')
    with zipfile.ZipFile(io.BytesIO(windows)) as z:
        assert len(z.namelist()) == len(set(z.namelist())), 'Duplicate ZIP entries'
        assert set(z.namelist()) == allowed, 'Unexpected files in public ZIP'
        assert z.read('BUILD_COMMIT.txt').decode().strip() == commit, 'Build commit mismatch'
        results = z.read('TEST_RESULTS.txt').decode()
        assert 'Source and packaged Windows verification passed.' in results, 'Build not finalized'
        assert 'Commit ' + commit in results, 'Test commit mismatch'
        exe = z.read('PrimalboundWorld.exe')
        assert exe[:2] == b'MZ' and len(exe) > 1000000, 'Invalid Windows executable'
        digest = hashlib.sha256(exe).hexdigest()
        assert digest == manifest['exe_sha256'], 'Executable checksum mismatch'
        sums = z.read('SHA256SUMS.txt').decode()
        assert sums.split()[0] == digest, 'Embedded checksum mismatch'
        if launcher_required:
            launcher = z.read('PrimalboundLauncher.exe')
            assert launcher[:2] == b'MZ' and len(launcher) > 4096, 'Invalid Windows launcher'
            launcher_digest = hashlib.sha256(launcher).hexdigest()
            assert manifest.get('launcher_sha256') == launcher_digest, 'Launcher checksum mismatch'
            assert launcher_digest in sums, 'Embedded launcher checksum missing'


def download(artifact, inner_name):
    data = gh('api', f'repos/{SOURCE}/actions/artifacts/{artifact["id"]}/zip', binary=True)
    if artifact.get('digest'):
        assert artifact['digest'] == 'sha256:' + hashlib.sha256(data).hexdigest(), 'Artifact checksum mismatch'
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        assert z.namelist() == [inner_name], 'Unexpected artifact contents'
        return z.read(inner_name)


def release_notes(readme_text, number):
    first_section = re.split(r'\n(?:---|##? )', readme_text, maxsplit=1)[0]
    assert re.match(rf'# Primalbound World M{re.escape(display_version(number))}(?:\s|$)', first_section), 'Milestone release notes do not match the verified build'
    bullets = [line.strip() for line in first_section.splitlines()
               if line.startswith('- ') and not re.search(r'\bM\d+\b.*\b(queued|planned|next|coming soon)\b|\b(queued|planned|coming soon)\b.*\bM\d+\b', line, re.I)]
    assert bullets, 'Add player-facing changes to the verified milestone README before publication'
    return '\n'.join(bullets) + '\n\n'



def update_manifest(number, run_id, commit, windows, tag):
    return {
        'channel': 'stable',
        'version': display_version(number),
        'build': int(run_id),
        'commit': commit,
        'url': f'https://github.com/{DEST}/releases/download/{tag}/{ASSET}',
        'sha256': hashlib.sha256(windows).hexdigest(),
        'size': len(windows),
        'release_url': f'https://github.com/{DEST}/releases/tag/{tag}',
    }


def main():
    plan = json.loads((Path(__file__).resolve().parents[1] / 'release-plan.json').read_text(encoding='utf-8'))
    candidate = desktop_candidate(plan)
    if candidate is None:
        print('No Desktop batch has an explicit verified release handoff; no change.')
        return
    assert os.environ.get('DOWNLOADS_TOKEN'), 'Set DOWNLOADS_TOKEN to a token with Contents write access ONLY to primalbound-downloads'
    source = api(f'repos/{SOURCE}')
    target = api(f'repos/{DEST}', public=True)
    assert source['private'] and not target['private'], 'Unexpected repository visibility'
    run_id = candidate['run_id']
    run = api(f'repos/{SOURCE}/actions/runs/{run_id}')
    number = milestone(run)
    if number != candidate['milestone'] or run['head_sha'] != candidate['commit']:
        raise ValueError('Approved run is not the exact successful milestone build')
    artifacts = api(f'repos/{SOURCE}/actions/runs/{run_id}/artifacts?per_page=100')['artifacts']
    available = {a['name']: a for a in artifacts if not a['expired']}
    win_name = f'PrimalboundWorld-Windows-M{number}'
    proof_name = f'PrimalboundWorld-M{number}-Verification'
    if win_name not in available or proof_name not in available:
        raise ValueError('Approved Windows build lacks unexpired verification artifacts')
    releases = api(f'repos/{DEST}/releases?per_page=100', public=True)
    for release in releases:
        match = re.fullmatch(r'm(\d+(?:-\d+)?)-build-(\d+)', release['tag_name'])
        if match and not release['draft'] and (version_key(match[1]), int(match[2])) >= (version_key(number), run_id):
            print('Latest verified build is already published; no change.')
            return
    deferred = cadence_reason(plan, candidate, releases)
    if deferred:
        print(deferred)
        return
    windows = download(available[win_name], win_name + '.zip')
    verification = download(available[proof_name], proof_name + '.zip')
    validate(windows, verification, number, run['head_sha'])
    readme = api(f'repos/{SOURCE}/contents/README.md?ref={run["head_sha"]}')
    readme_text = base64.b64decode(readme['content']).decode('utf-8')
    patch_notes = release_notes(readme_text, number)
    verify_handoff(candidate, run, number, patch_notes)
    tag = f'm{number}-build-{run_id}'
    with tempfile.TemporaryDirectory() as folder:
        root = Path(folder)
        (root / ASSET).write_bytes(windows)
        (root / 'SHA256SUMS.txt').write_text(hashlib.sha256(windows).hexdigest() + '  ' + ASSET + '\n')
        notes = root / 'notes.md'
        launcher_release = version_key(number) >= (20, 3)
        if launcher_release:
            update = update_manifest(number, run_id, run['head_sha'], windows, tag)
            (root / UPDATE_ASSET).write_text(json.dumps(update, indent=2) + '\n', encoding='utf-8')
        entrypoint = '**PrimalboundLauncher.exe**' if launcher_release else '**PrimalboundWorld.exe**'
        update_note = 'Future verified Stable builds are offered through the launcher; updating is optional and PLAY CURRENT VERSION remains available.\n' if launcher_release else 'This build predates the self-updater.\n'
        notes.write_text(f'## Primalbound World M{display_version(number)} — Windows playtest\n\n{patch_notes}Download **{ASSET}**, extract the whole ZIP, and run {entrypoint}. No Godot installation is needed.\n\nRead PLAYTEST.txt for controls, save migration and known limits. This is a development playtest.\n\nSource and packaged Windows verification passed for build `{run["head_sha"]}`. A SHA-256 checksum is attached.\n\n{update_note}', encoding='utf-8')
        existing = next((r for r in releases if r['tag_name'] == tag), None)
        if existing is None:
            gh('release', 'create', tag, '--repo', DEST, '--draft', '--title', f'Primalbound World M{display_version(number)} — Windows playtest', '--notes-file', str(notes), public=True)
        else:
            assert existing['draft'], 'Do not overwrite a published release'
            gh('release', 'edit', tag, '--repo', DEST, '--title', f'Primalbound World M{display_version(number)} — Windows playtest', '--notes-file', str(notes), public=True)
        upload_files = [str(root / ASSET), str(root / 'SHA256SUMS.txt')]
        if version_key(number) >= (20, 3):
            upload_files.append(str(root / UPDATE_ASSET))
        gh('release', 'upload', tag, *upload_files, '--repo', DEST, '--clobber', public=True)
        release = next((item for item in api(f'repos/{DEST}/releases?per_page=100', public=True) if item['tag_name'] == tag), None)
        assert release is not None, 'Release draft was not found'
        required_assets = {ASSET, 'SHA256SUMS.txt'}
        if version_key(number) >= (20, 3):
            required_assets.add(UPDATE_ASSET)
        assert required_assets <= {a['name'] for a in release['assets']}, 'Missing release assets'
        # Recheck revocation and cadence immediately before public visibility.
        latest_plan_file = api(f'repos/{SOURCE}/contents/release-plan.json?ref=main')
        latest_plan = json.loads(base64.b64decode(latest_plan_file['content']))
        if desktop_candidate(latest_plan) != candidate:
            raise ValueError('Release handoff changed during preparation; leave draft private')
        fresh_releases = api(f'repos/{DEST}/releases?per_page=100', public=True)
        deferred = cadence_reason(latest_plan, candidate, fresh_releases)
        if deferred:
            print(deferred + ' Prepared assets remain in a private draft.')
            return
        gh('release', 'edit', tag, '--repo', DEST, '--draft=false', '--latest', public=True)
    print(f'Published https://github.com/{DEST}/releases/latest')



if __name__ == '__main__':
    main()
