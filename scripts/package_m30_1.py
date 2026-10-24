"""Export and package M30.1; require source and packaged Windows suites to match HEAD."""
from __future__ import annotations
import argparse, hashlib, json, os, re, shutil, subprocess, zipfile
from pathlib import Path
from verify_m30_1 import CHECKS,is_gdscript_cache_shutdown

ROOT=Path(__file__).resolve().parents[1]
BUILD=ROOT/'build'
REPORTS=ROOT/'reports'/'m30-1'
BASELINE='94bb13a422547900dd91aa16fb83e80a945401b9'

def release_number():
    match=re.search(r'^config/version="0\.(\d+)\.(\d+)"$',(ROOT/'project.godot').read_text(encoding='utf-8'),re.M)
    if not match:raise RuntimeError('Expected a 0.<milestone>.<update> project version')
    milestone,update=map(int,match.groups())
    return str(milestone) if update==0 else f'{milestone}-{update}'

def run(command,name,env):
    result=subprocess.run(command,cwd=ROOT,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,encoding='utf-8',errors='replace',timeout=600)
    (REPORTS/(name+'.log')).write_text(result.stdout,encoding='utf-8')
    if name=='export':
        savepack_done='savepack' in result.stdout and '[ DONE ]' in result.stdout
        executable=BUILD/'PrimalboundWorld.exe'
        if 'ERROR:' in result.stdout or not savepack_done or not executable.exists() or executable.stat().st_size<1000000:raise RuntimeError(name+' failed: '+result.stdout)
    elif result.returncode or 'ERROR:' in result.stdout:raise RuntimeError(name+' failed: '+result.stdout)

def verify_reports(kind):
    summaries=[]
    for name,marker,_ in CHECKS:
        text=(REPORTS/kind/(name+'.log')).read_text(encoding='utf-8')
        errors=[line for line in text.splitlines() if line.startswith('ERROR:')]
        if marker not in text or 'FAIL:' in text or 'SCRIPT ERROR:' in text or (errors and not is_gdscript_cache_shutdown(name,text)):raise RuntimeError('Missing/failed '+kind+' verification: '+name)
        summaries.extend(line for line in text.splitlines() if '[Primalbound World]' in line and 'PASS:' in line)
    return summaries

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--godot',default='godot')
    parser.add_argument('--templates',type=Path)
    parser.add_argument('--finalize',action='store_true')
    args=parser.parse_args()
    number=release_number();display=number.replace('-', '.')
    BUILD.mkdir(exist_ok=True);REPORTS.mkdir(parents=True,exist_ok=True)
    summaries=verify_reports('source')
    if args.finalize:summaries+=verify_reports('windows')
    commit=subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip()
    if subprocess.check_output(['git','status','--porcelain','--untracked-files=normal'],cwd=ROOT,text=True).strip():raise RuntimeError('Commit source changes before packaging')
    source_meta=json.loads((REPORTS/'source'/'verification.json').read_text(encoding='utf-8'))
    if source_meta['commit']!=commit or source_meta['baseline']!=BASELINE or source_meta['modes']!=[entry[0] for entry in CHECKS]:raise RuntimeError('Source reports do not match this M30.1 release, baseline and full suite list')
    if not args.finalize:
        env=dict(os.environ)
        if args.templates:
            profile=BUILD/'export-profile';target=profile/'Godot'/'export_templates'/'4.7.2.stable';target.mkdir(parents=True,exist_ok=True)
            for name in ['windows_release_x86_64.exe','windows_release_x86_64_console.exe','version.txt']:shutil.copy2(args.templates/name,target/name)
            env.update(APPDATA=str(profile),LOCALAPPDATA=str(profile))
        run([args.godot,'--headless','--path',str(ROOT),'--script','res://tests/write_notices.gd'],'notices',env)
        run([args.godot,'--headless','--path',str(ROOT),'--export-release','Windows Desktop',str(BUILD/'PrimalboundWorld.exe')],'export',env)
    executable=BUILD/'PrimalboundWorld.exe';launcher=BUILD/'PrimalboundLauncher.exe'
    if not executable.exists() or executable.stat().st_size<1000000:raise RuntimeError('Missing Windows export')
    if not launcher.exists() or launcher.stat().st_size<4096 or launcher.read_bytes()[:2]!=b'MZ':raise RuntimeError('Missing or invalid native launcher')
    copies={'docs/PLAYTEST_M30_1.md':'PLAYTEST.txt','docs/ASSET_CREDITS.md':'ASSET_CREDITS.txt','assets/models/KAYKIT_LICENSE.txt':'KAYKIT_LICENSE.txt','assets/models/License.txt':'QUATERNIUS_LICENSE.txt','assets/kaykit_dungeon/LICENSE.txt':'KAYKIT_DUNGEON_LICENSE.txt'}
    for source,destination in copies.items():shutil.copy2(ROOT/source,BUILD/destination)
    readme=f'PRIMALBOUND WORLD M{display} / AUTO-UPDATER\nExtract this archive once and run PrimalboundLauncher.exe.\nThe launcher checks the verified Stable release and offers UPDATE & PLAY. Updates are downloaded, SHA-256 verified and staged before installation.\nPrimalboundWorld.exe also opens the launcher by default; --play starts the game directly.\nSave files stay in the separate PrimalboundWorldPrototype user-data folder and are never replaced by updates.\nM30.1 adds plant research and Refined and Prime Tonics at the Herbalist Hut, with physical facility displays that reflect Sanctuary upgrades and discoveries. It stores new plant research and tonic stock in schema 301 at user://m30_1_progress.json and leaves the M30 source save untouched. M30 routes, facilities, M29 Journey and contracts, M28 professions, M27 Training Grounds, M26 Growth and Prime, M25 Mutant Guardians, M24 hybrids and music, M23 breeding, M22 companions, and M21 shared homestead production remain available.\n'
    (BUILD/'README.txt').write_text(readme,encoding='utf-8')
    (BUILD/'BUILD_COMMIT.txt').write_text(commit+'\n',encoding='utf-8')
    digest=hashlib.sha256(executable.read_bytes()).hexdigest();launcher_digest=hashlib.sha256(launcher.read_bytes()).hexdigest()
    if args.finalize:
        windows_meta=json.loads((REPORTS/'windows'/'verification.json').read_text(encoding='utf-8'))
        if windows_meta['commit']!=commit or windows_meta['baseline']!=BASELINE or windows_meta['executable_sha256']!=digest or windows_meta['modes']!=[entry[0] for entry in CHECKS]:raise RuntimeError('Packaged Windows report does not match the release commit and executable')
    (BUILD/'SHA256SUMS.txt').write_text(digest+'  PrimalboundWorld.exe\n'+launcher_digest+'  PrimalboundLauncher.exe\n',encoding='utf-8')
    (BUILD/'TEST_RESULTS.txt').write_text('Commit '+commit+'\n'+('Source and packaged Windows verification passed.\n' if args.finalize else 'Source verification passed; packaged Windows verification pending.\n')+'\n'.join(summaries)+'\n',encoding='utf-8')
    names=['PrimalboundWorld.exe','PrimalboundLauncher.exe','README.txt','PLAYTEST.txt','BUILD_COMMIT.txt','SHA256SUMS.txt','TEST_RESULTS.txt','THIRD_PARTY_NOTICES.txt',*copies.values()]
    with zipfile.ZipFile(BUILD/f'PrimalboundWorld-Windows-M{number}.zip','w',zipfile.ZIP_DEFLATED,compresslevel=9) as archive:
        for name in dict.fromkeys(names):archive.write(BUILD/name,name)
    source_zip=f'PrimalboundWorld-M{number}-Source.zip'
    subprocess.run(['git','archive','--format=zip',f'--prefix=PrimalboundWorld-M{display}/','-o',str(BUILD/source_zip),'HEAD'],cwd=ROOT,check=True)
    manifest={'commit':commit,'baseline':BASELINE,'exe_sha256':digest,'launcher_sha256':launcher_digest,'source_suites':len(CHECKS),'windows_suites':len(CHECKS) if args.finalize else 0,'godot':'4.7.2.stable','artifacts':{}}
    for name in [f'PrimalboundWorld-Windows-M{number}.zip',source_zip]:manifest['artifacts'][name]=hashlib.sha256((BUILD/name).read_bytes()).hexdigest()
    (REPORTS/f'M{number}-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf-8')
    with zipfile.ZipFile(BUILD/f'PrimalboundWorld-M{number}-Verification.zip','w',zipfile.ZIP_DEFLATED) as archive:
        for file in REPORTS.rglob('*'):
            if file.is_file() and (file.suffix in ['.log','.png','.json'] or file.name==f'M{number}-manifest.json') and (file.parent.name in ['source','windows'] or file.name.startswith(f'M{number}-') or file.name in ['export.log','notices.log']):archive.write(file,str(file.relative_to(REPORTS)))
    print(f'Packaged M{display} '+commit+(' with packaged Windows verification' if args.finalize else ' for packaged Windows verification'))

if __name__=='__main__':main()
