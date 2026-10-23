#!/usr/bin/env python3
from __future__ import annotations
import argparse, os, subprocess, sys
from pathlib import Path
CHECKS=[
 ('frontier-stronghold-test','[Primalbound World] FRONTIER STRONGHOLD PASS:',300),('frontier-stronghold-reload','[Primalbound World] FRONTIER STRONGHOLD PERSISTENCE PASS:',120),
 ('frontier-siege-test','[Primalbound World] FRONTIER SIEGE PASS:',240),('frontier-siege-reload','[Primalbound World] FRONTIER SIEGE PERSISTENCE PASS:',120),
 ('frontier-trade-test','[Primalbound World] FRONTIER TRADE PASS:',240),('frontier-trade-reload','[Primalbound World] FRONTIER TRADE PERSISTENCE PASS:',120),
 ('frontier-home-test','[Primalbound World] FRONTIER HOME PASS:',240),('frontier-home-reload','[Primalbound World] FRONTIER HOME PERSISTENCE PASS:',120),
 ('settlement-test','[Primalbound World] SETTLEMENT PASS:',180),('settlement-reload','[Primalbound World] SETTLEMENT PERSISTENCE PASS:',90),
 ('homestead-test','[Primalbound World] HOMESTEAD PASS:',180),('homestead-reload','[Primalbound World] HOMESTEAD PERSISTENCE PASS:',90),
 ('wasd-test','[Primalbound World] WASD PASS:',90),('riding-test','[Primalbound World] RIDING PASS:',180),('riding-reload','[Primalbound World] RIDING PERSISTENCE PASS:',90),
 ('squad-test','[Primalbound World] SQUAD PASS:',100),('squad-reload','[Primalbound World] SQUAD PERSISTENCE PASS:',90),
 ('gear-test','[Primalbound World] GEAR PASS:',180),('gear-reload','[Primalbound World] GEAR PERSISTENCE PASS:',90),
 ('self-test','[Primalbound World] PASS:',180),('verify-persistence','[Primalbound World] PERSISTENCE PASS:',60),('presentation-test','[Primalbound World] PRESENTATION PASS:',180),
 ('frontier-test','[Primalbound World] FRONTIER PASS:',180),('frontier-reload','[Primalbound World] FRONTIER PERSISTENCE PASS:',60),
 ('sanctuary-test','[Primalbound World] SANCTUARY PASS:',180),('sanctuary-reload','[Primalbound World] SANCTUARY PERSISTENCE PASS:',60),
 ('expedition-test','[Primalbound World] EXPEDITION PASS:',420),('expedition-reload','[Primalbound World] EXPEDITION PERSISTENCE PASS:',90),('expedition-travel-test','[Primalbound World] EXPEDITION TRAVEL PASS:',180)]
def main()->int:
 p=argparse.ArgumentParser();p.add_argument('--godot',default='godot');a=p.parse_args();root=Path(__file__).resolve().parents[1];report=root/'reports';report.mkdir(exist_ok=True);env=dict(os.environ,GODOT_SILENCE_ROOT_WARNING='1')
 commands=[('import',['--editor','--quit'],'',150)]+[(n,['--fixed-fps','60','--','--'+n],m,t) for n,m,t in CHECKS]
 for name,flags,marker,limit in commands:
  try:r=subprocess.run([a.godot,'--headless','--path',str(root),*flags],cwd=root,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=limit,text=True,encoding='utf-8',errors='replace',check=False)
  except (OSError,subprocess.TimeoutExpired) as exc:print(f'FAIL {name}: {exc}',file=sys.stderr);return 1
  (report/f'{name}.log').write_text(r.stdout,encoding='utf-8');bad=r.returncode!=0 or any(x in r.stdout for x in ('SCRIPT ERROR:','ERROR:','FAIL:')) or (marker and marker not in r.stdout)
  if bad:print(r.stdout,file=sys.stderr);print(f'FAIL {name} (exit {r.returncode})',file=sys.stderr);return 1
  print('\n'.join(x for x in r.stdout.splitlines() if '[Primalbound World]' in x) or 'PASS import',flush=True)
 print('All M15 source suites and separate-process persistence checks passed.',flush=True);return 0
if __name__=='__main__':raise SystemExit(main())
