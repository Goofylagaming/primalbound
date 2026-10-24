"""Run the M22 party suites and every inherited M21/M20 source regression."""
from __future__ import annotations
import argparse, os, subprocess, sys, hashlib, json
from pathlib import Path
from verify_m21 import CHECKS as M21_CHECKS

CHECKS=[
    ('companion-party-test','[Primalbound World] M22 PERSISTENCE PASS:',60),
    ('companion-party-reload','[Primalbound World] M22 PERSISTENCE PASS: separate process',60),
    ('companion-party-clock','[Primalbound World] M22 CLOCK PASS:',60),
    ('companion-party-ui','[Primalbound World] M22 UI PASS:',120),
]+M21_CHECKS

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--godot',required=True)
    parser.add_argument('--packaged',action='store_true')
    args=parser.parse_args()
    root=Path(__file__).resolve().parents[1]
    report=root/'reports'/('windows' if args.packaged else 'source')
    report.mkdir(parents=True,exist_ok=True)
    profile=root/'build'/('test-profile-windows' if args.packaged else 'test-profile-source')
    profile.mkdir(parents=True,exist_ok=True)
    env=dict(os.environ,APPDATA=str(profile),LOCALAPPDATA=str(profile),XDG_DATA_HOME=str(profile),XDG_CONFIG_HOME=str(profile),GODOT_SILENCE_ROOT_WARNING='1')
    commands=[(name,['--fixed-fps','60','--','--'+name],marker,timeout) for name,marker,timeout in CHECKS]
    if not args.packaged:commands.insert(0,('import',['--editor','--quit'],'',300))
    for name,flags,marker,timeout in commands:
        command=[args.godot,'--headless']+([] if args.packaged else ['--path',str(root)])+flags
        try:
            result=subprocess.run(command,cwd=root,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=timeout,text=True,encoding='utf-8',errors='replace')
        except subprocess.TimeoutExpired as exc:
            output=exc.stdout or ''
            if isinstance(output,bytes):output=output.decode('utf-8','replace')
            (report/(name+'.log')).write_text(output,encoding='utf-8')
            print(output,flush=True);print(f'FAIL {name}: timed out after {timeout}s',flush=True);return 1
        except OSError as exc:
            print(f'FAIL {name}: {exc}',flush=True);return 1
        (report/(name+'.log')).write_text(result.stdout,encoding='utf-8')
        log_failed=any(value in result.stdout for value in ['SCRIPT ERROR:','ERROR:','FAIL:'])
        required_markers=[marker] if marker else []
        if name=='companion-party-test':required_markers += ['[Primalbound World] M22 MIGRATION PASS:','[Primalbound World] M22 PARTY PASS:','[Primalbound World] M22 GEAR PASS:','[Primalbound World] M22 ENCOUNTER PASS:']
        if name=='companion-party-ui':required_markers += ['[Primalbound World] M22 UI PASS:']
        marker_missing=any(value not in result.stdout for value in required_markers)
        clean_travel_shutdown=(name=='expedition-travel-test' and not log_failed and not marker_missing)
        if log_failed or marker_missing or (result.returncode and not clean_travel_shutdown):
            print(result.stdout,flush=True);print('FAIL '+name,flush=True);return 1
        if result.returncode and clean_travel_shutdown:
            print('PASS expedition-travel-test / accepted Godot Windows shutdown exit after clean completion marker',flush=True)
        print('\n'.join(line for line in result.stdout.splitlines() if '[Primalbound World]' in line) or 'PASS import',flush=True)
    commit=subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip()
    executable=Path(args.godot)
    metadata={'commit':commit,'baseline':'66bbc295dce977b1cf73581130d6dfad2484f18a','modes':[entry[0] for entry in CHECKS],'packaged':args.packaged,'executable_sha256':hashlib.sha256(executable.read_bytes()).hexdigest() if executable.is_file() else None}
    (report/'verification.json').write_text(json.dumps(metadata,indent=2)+'\n',encoding='utf-8')
    print('M22 verification complete',flush=True)
    return 0

if __name__=='__main__':sys.exit(main())
