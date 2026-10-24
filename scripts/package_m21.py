"""Export and package M21; fail closed unless every required report has its marker."""
from __future__ import annotations
import argparse, hashlib, json, os, re, shutil, subprocess, zipfile
from pathlib import Path
from verify_m21 import CHECKS
ROOT=Path(__file__).resolve().parents[1];BUILD=ROOT/'build';REPORTS=ROOT/'reports'
def release_number():
 version=re.search(r'^config/version="0\.(\d+)\.(\d+)"$',(ROOT/'project.godot').read_text(encoding='utf-8'),re.M)
 if not version:raise RuntimeError('Expected a 0.<milestone>.<update> project version')
 milestone,update=map(int,version.groups())
 return str(milestone) if update==0 else f'{milestone}-{update}'
def run(command,name,env):
 r=subprocess.run(command,cwd=ROOT,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,encoding='utf-8',errors='replace',timeout=600)
 (REPORTS/(name+'.log')).write_text(r.stdout,encoding='utf-8')
 fatal='ERROR:' in r.stdout
 if name=='export':
  savepack_done='savepack' in r.stdout and '[ DONE ]' in r.stdout
  exe=BUILD/'PrimalboundWorld.exe'
  if fatal or not savepack_done or not exe.exists() or exe.stat().st_size<1000000:raise RuntimeError(name+' failed: '+r.stdout)
 elif r.returncode or fatal:raise RuntimeError(name+' failed: '+r.stdout)
def verify_reports(kind):
 summaries=[]
 for name,marker,_ in CHECKS:
  path=REPORTS/kind/(name+'.log');text=path.read_text(encoding='utf-8')
  if marker not in text or any(x in text for x in ['ERROR:','FAIL:']):raise RuntimeError('Missing/failed '+kind+' verification: '+name)
  summaries.extend(line for line in text.splitlines() if '[Primalbound World]' in line and 'PASS:' in line)
 return summaries
def main():
 p=argparse.ArgumentParser();p.add_argument('--godot',default='godot');p.add_argument('--templates',type=Path);p.add_argument('--finalize',action='store_true');a=p.parse_args()
 number=release_number();display=number.replace('-','.')
 BUILD.mkdir(exist_ok=True);REPORTS.mkdir(exist_ok=True);summaries=verify_reports('source')
 if a.finalize:summaries+=verify_reports('windows')
 commit=subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip()
 if subprocess.check_output(['git','status','--porcelain','--untracked-files=normal'],cwd=ROOT,text=True).strip():raise RuntimeError('Commit tracked source changes before packaging')
 source_meta=json.loads((REPORTS/'source'/'verification.json').read_text())
 if source_meta['commit']!=commit or source_meta['modes']!=[c[0] for c in CHECKS]:raise RuntimeError('Source reports do not match this release commit and all suites')
 if not a.finalize:
  env=dict(os.environ)
  if a.templates:
   profile=BUILD/'export-profile';target=profile/'Godot'/'export_templates'/'4.7.2.stable';target.mkdir(parents=True,exist_ok=True)
   for name in ['windows_release_x86_64.exe','windows_release_x86_64_console.exe','version.txt']:shutil.copy2(a.templates/name,target/name)
   env.update(APPDATA=str(profile),LOCALAPPDATA=str(profile))
  run([a.godot,'--headless','--path',str(ROOT),'--script','res://tests/write_notices.gd'],'notices',env)
  run([a.godot,'--headless','--path',str(ROOT),'--export-release','Windows Desktop',str(BUILD/'PrimalboundWorld.exe')],'export',env)
 exe=BUILD/'PrimalboundWorld.exe';launcher=BUILD/'PrimalboundLauncher.exe'
 if not exe.exists() or exe.stat().st_size<1000000:raise RuntimeError('Missing export')
 if not launcher.exists() or launcher.stat().st_size<4096 or launcher.read_bytes()[:2]!=b'MZ':raise RuntimeError('Missing/invalid native launcher')
 copies={'docs/PLAYTEST_M21.md':'PLAYTEST.txt','docs/ASSET_CREDITS.md':'ASSET_CREDITS.txt','assets/models/KAYKIT_LICENSE.txt':'KAYKIT_LICENSE.txt','assets/models/License.txt':'QUATERNIUS_LICENSE.txt','assets/kaykit_dungeon/LICENSE.txt':'KAYKIT_DUNGEON_LICENSE.txt'}
 for source,destination in copies.items():shutil.copy2(ROOT/source,BUILD/destination)
 (BUILD/'README.txt').write_text(f'PRIMALBOUND WORLD M{display} / AUTO-UPDATER\nExtract this entire archive once and run PrimalboundLauncher.exe.\nThe launcher checks the verified Stable release and offers UPDATE & PLAY. Chosen updates are downloaded, SHA-256 verified, staged outside the install folder, rolled back on install failure, and then Primalbound reopens.\nPrimalboundWorld.exe also opens the launcher by default; --play starts the game directly.\nSave files remain in the separate PrimalboundWorldPrototype user-data folder and are never replaced by updates.\nM21 adds Sanctuary Expedition Lodge missions; M20.2/M20.3 progress imports safely into a separate M21 save. M{display} adds offline homestead production.\n',encoding='utf-8')
 (BUILD/'BUILD_COMMIT.txt').write_text(commit+'\n',encoding='utf-8');digest=hashlib.sha256(exe.read_bytes()).hexdigest();launcher_digest=hashlib.sha256(launcher.read_bytes()).hexdigest()
 if a.finalize:
  windows_meta=json.loads((REPORTS/'windows'/'verification.json').read_text())
  if windows_meta['commit']!=commit or windows_meta['executable_sha256']!=digest or windows_meta['modes']!=[c[0] for c in CHECKS]:raise RuntimeError('Packaged Windows reports do not match this executable/commit')
 (BUILD/'SHA256SUMS.txt').write_text(digest+'  PrimalboundWorld.exe\n'+launcher_digest+'  PrimalboundLauncher.exe\n',encoding='utf-8')
 (BUILD/'TEST_RESULTS.txt').write_text('Commit '+commit+'\n'+('Source and packaged Windows verification passed.\n' if a.finalize else 'Source verification passed; Windows verification pending.\n')+'\n'.join(summaries)+'\n',encoding='utf-8')
 names=['PrimalboundWorld.exe','PrimalboundLauncher.exe','README.txt','PLAYTEST.txt','BUILD_COMMIT.txt','SHA256SUMS.txt','TEST_RESULTS.txt','THIRD_PARTY_NOTICES.txt',*copies.values()]
 with zipfile.ZipFile(BUILD/f'PrimalboundWorld-Windows-M{number}.zip','w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
  for name in dict.fromkeys(names):z.write(BUILD/name,name)
 source_zip=f'PrimalboundWorld-M{number}-Source.zip'
 subprocess.run(['git','archive','--format=zip',f'--prefix=PrimalboundWorld-M{display}/','-o',str(BUILD/source_zip),'HEAD'],cwd=ROOT,check=True)
 manifest={'commit':commit,'baseline':'591678dfe5b3c1fb3ae4ca44738e407039c37100','exe_sha256':digest,'launcher_sha256':launcher_digest,'source_suites':len(CHECKS),'windows_suites':len(CHECKS) if a.finalize else 0,'godot':'4.7.2.stable','artifacts':{}}
 for name in [f'PrimalboundWorld-Windows-M{number}.zip',source_zip]:manifest['artifacts'][name]=hashlib.sha256((BUILD/name).read_bytes()).hexdigest()
 (REPORTS/f'M{number}-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
 with zipfile.ZipFile(BUILD/f'PrimalboundWorld-M{number}-Verification.zip','w',zipfile.ZIP_DEFLATED) as z:
  for file in REPORTS.rglob('*'):
   if file.is_file() and (file.suffix in ['.log','.png','.json'] or file.name==f'M{number}-manifest.json') and (file.parent.name in ['source','windows'] or file.name.startswith(f'M{number}-') or file.name in ['export.log','notices.log']):z.write(file,str(file.relative_to(REPORTS)))
 print(f'Packaged M{display} '+commit+(' with Windows verification' if a.finalize else ' for Windows verification'))
if __name__=='__main__':main()
