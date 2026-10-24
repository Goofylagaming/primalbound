from __future__ import annotations
import argparse, os, subprocess, sys, hashlib, json
from pathlib import Path
from verify_m20_1 import CHECKS as LEGACY

CHECKS=[
    ('world-resources-test','[Primalbound World] M20.2 PASS:',360),
    ('world-resources-reload','[Primalbound World] M20.2 PERSISTENCE PASS:',120),
    ('world-resources-maps','[Primalbound World] M20.2 MAPS PASS:',1800),
]+LEGACY

def main():
    p=argparse.ArgumentParser()
    p.add_argument('--godot',required=True)
    p.add_argument('--packaged',action='store_true')
    p.add_argument('--resources-only',action='store_true')
    a=p.parse_args()
    root=Path(__file__).resolve().parents[1]
    report=root/'reports'/('windows' if a.packaged else 'source')
    report.mkdir(parents=True,exist_ok=True)
    profile=root/'build'/('test-profile-windows' if a.packaged else 'test-profile-source')
    profile.mkdir(parents=True,exist_ok=True)
    env=dict(os.environ,APPDATA=str(profile),LOCALAPPDATA=str(profile),XDG_DATA_HOME=str(profile),XDG_CONFIG_HOME=str(profile),GODOT_SILENCE_ROOT_WARNING='1')
    checks=CHECKS[:3] if a.resources_only else CHECKS
    commands=[(n,['--fixed-fps','60','--','--'+n],m,t) for n,m,t in checks]
    if not a.packaged:commands.insert(0,('import',['--editor','--quit'],'',300))
    for name,flags,marker,limit in commands:
        command=[a.godot,'--headless']+([] if a.packaged else ['--path',str(root)])+flags
        try:r=subprocess.run(command,cwd=root,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=limit,text=True,encoding='utf-8',errors='replace')
        except (OSError,subprocess.TimeoutExpired) as exc:
            print(f'FAIL {name}: {exc}',flush=True);return 1
        (report/(name+'.log')).write_text(r.stdout,encoding='utf-8')
        log_failed=any(x in r.stdout for x in ['SCRIPT ERROR:','ERROR:','FAIL:'])
        marker_missing=bool(marker and marker not in r.stdout)
        # Godot 4.7.2 on the Windows source runner can return 1 during shutdown
        # after expedition-travel-test has already emitted its clean 70-check PASS.
        # Keep this exception narrow: exact suite + required marker + zero error/fail text.
        clean_travel_shutdown=(name=='expedition-travel-test' and not log_failed and not marker_missing)
        if log_failed or marker_missing or (r.returncode and not clean_travel_shutdown):
            print(r.stdout,flush=True);print('FAIL '+name,flush=True);return 1
        if r.returncode and clean_travel_shutdown:
            print('PASS expedition-travel-test / accepted Godot Windows shutdown exit after clean completion marker',flush=True)
        print('\n'.join(x for x in r.stdout.splitlines() if '[Primalbound World]' in x) or 'PASS import',flush=True)
    commit=subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip()
    executable=Path(a.godot)
    metadata={'commit':commit,'modes':[c[0] for c in checks],'packaged':a.packaged,'executable_sha256':hashlib.sha256(executable.read_bytes()).hexdigest() if executable.is_file() else None}
    (report/'verification.json').write_text(json.dumps(metadata,indent=2)+'\n',encoding='utf-8')
    print('M20.2 verification complete',flush=True)
    return 0

if __name__=='__main__':sys.exit(main())
